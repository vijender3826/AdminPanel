"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import Modal from "@/components/common/Modal";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import { useAuth } from "@/context/AuthContext";
import { Fetch, Delete } from "@/hooks/apiUtils";
import { getAccessPoints } from "@/hooks/general";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";
import FormRenderer from "@/components/common/FormRender";
import ItemListTable from "./components/ItemMasterGroupUI";
import { useCallback, useEffect, useMemo, useState } from "react";
import ConfirmationModal from "@/components/crud/ConfirmationModal";

const filterOptions = [{ label: "Title", value: "title" }];

const Page: React.FC = () => {
  const formType = "Packing Master";
  const { data, loading, error } = useFetch(formType);

  const [tableData, setTableData] = useState<any[]>([]);
  const [editLoading, setEditLoading] = useState(false);
  const [editRecord, setEditRecord] = useState<any>(null);
  const [isModalVisible, setModalVisible] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [paginationState, setPaginationState] = useState<any>();
  const [selectedBundle, setSelectedBundle] = useState<any>(null);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [shouldRefreshAfterEdit, setShouldRefreshAfterEdit] = useState(false);

  const { user } = useAuth();
  let operationsAllowed =
    endpoints[formType]?.operations || getAccessPoints(user, formType);
  operationsAllowed = { ...operationsAllowed, create: false, read: false };

  useEffect(() => {
    const responseData = data?.data;
    const result = Array.isArray(responseData?.result)
      ? responseData.result
      : Array.isArray(responseData)
      ? responseData
      : [];
    if (result.length) setTableData(result);
    else if (!loading && !error) setTableData(result);

    if (responseData?.pagination) setPaginationState(responseData.pagination);
  }, [data, loading, error]);

  const refreshBundles = useCallback(
    async (activeProductId?: string) => {
      try {
        const apiResponse: any = await Fetch(
          endpoints[formType].url,
          {},
          5000,
          true,
          false
        );
        const payload = apiResponse?.data ?? {};
        const resultList = Array.isArray(payload?.result)
          ? payload.result
          : Array.isArray(payload)
          ? payload
          : [];
        setTableData(resultList);
        if (payload?.pagination) setPaginationState(payload.pagination);
        if (activeProductId && Array.isArray(resultList)) {
          return resultList.find(
            (item: any) =>
              item.productId === activeProductId || item._id === activeProductId
          );
        }
      } catch (err) {
        console.log("Failed to refresh bundles:", err);
      }
      return undefined;
    },
    [formType]
  );

  const handleTotalClick = useCallback(
    async ({ row, productId, groupId }: any) => {
      const targetProductId =
        productId ?? row?.productId ?? row?._id ?? selectedBundle?.productId;
      const targetGroupId = groupId ?? row?.groupId ?? selectedBundle?.groupId;
      if (!targetProductId || !targetGroupId) return;

      try {
        const response: any = await Fetch(
          "/api/master",
          { group: targetGroupId, product: targetProductId, pagination: false },
          5000,
          true,
          false
        );

        const payload = response?.data ?? response ?? {};
        const resultArray = Array.isArray(payload?.result)
          ? payload.result
          : Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.data)
          ? payload.data
          : [];

        const aggregatedRow =
          tableData.find(
            (item: any) =>
              item.productId === targetProductId || item._id === targetProductId
          ) ??
          row ??
          selectedBundle;

        setSelectedBundle({
          ...aggregatedRow,
          productId: targetProductId,
          groupId: targetGroupId,
          title:
            aggregatedRow?.title ??
            row?.title ??
            `${aggregatedRow?.groupName ?? ""} - ${
              aggregatedRow?.productName ?? ""
            }`,
          totalItems: Array.isArray(resultArray)
            ? resultArray.length
            : aggregatedRow?.totalItems ?? 0,
          availableUnits: aggregatedRow?.availableUnits,
          response: Array.isArray(resultArray) ? resultArray : [],
        });
        setModalVisible(true);
      } catch (err) {
        console.log("Failed to fetch bundle details:", err);
      }
    },
    [tableData, selectedBundle]
  );

  const columns = useMemo(
    () => [
      { key: "_id", label: "ID", sortable: true },
      { key: "title", label: "Title", sortable: true },
      { key: "availableUnits", label: "Available Units", sortable: true },
      {
        key: "totalItems",
        label: "Total Count",
        isMultiPurpose: true,
        multiPurposeProps: {
          type: "button",
          onClick: handleTotalClick,
        },
      },
    ],
    [handleTotalClick]
  );

  const handleCloseModal = () => {
    setModalVisible(false);
    setSelectedBundle(null);
  };

  const handleEditRequest = useCallback(async (item: any) => {
    if (!item?._id) return;
    try {
      setEditLoading(true);
      const apiResponse: any = await Fetch(
        `${endpoints["Item Master Group"].url}/${item._id}`,
        {},
        5000,
        true,
        false
      );
      const payload = apiResponse?.data ?? apiResponse ?? {};
      const record = payload?.data ?? payload;
      setEditRecord(record);
      setEditModalVisible(true);
    } catch (err) {
      console.log("Failed to load item for editing:", err);
    } finally {
      setEditLoading(false);
    }
  }, []);

  const handleDeleteRequest = useCallback((item: any) => {
    if (!item?._id) return;
    setDeleteTarget(item);
    setDeleteModalVisible(true);
  }, []);

  const handleConfirmDelete = useCallback(
    async (id: string) => {
      if (!id) return;
      try {
        await Delete(`${endpoints["Item Master Group"].url}/${id}`);
        setDeleteModalVisible(false);
        setDeleteTarget(null);

        if (selectedBundle) {
          const updatedRow = await refreshBundles(
            selectedBundle.productId || selectedBundle._id
          );
          if (updatedRow) {
            await handleTotalClick({
              row: updatedRow,
              productId: updatedRow.productId ?? updatedRow._id,
              groupId: updatedRow.groupId,
            });
          } else {
            setModalVisible(false);
            setSelectedBundle(null);
            await refreshBundles();
          }
        } else {
          await refreshBundles();
        }
      } catch (err) {
        console.log("Failed to delete bundle item:", err);
      }
    },
    [handleTotalClick, refreshBundles, selectedBundle]
  );

  const closeEditModal = useCallback(() => {
    setEditModalVisible(false);
    setEditRecord(null);
    setShouldRefreshAfterEdit(false);
  }, []);

  const handleEditModalClose = useCallback(async () => {
    const requiresRefresh = shouldRefreshAfterEdit;
    setEditModalVisible(false);
    setEditRecord(null);
    setShouldRefreshAfterEdit(false);

    if (!requiresRefresh) return;

    if (selectedBundle) {
      const updatedRow = await refreshBundles(
        selectedBundle.productId || selectedBundle._id
      );
      if (updatedRow) {
        await handleTotalClick({
          row: updatedRow,
          productId: updatedRow.productId ?? updatedRow._id,
          groupId: updatedRow.groupId,
        });
      } else {
        setModalVisible(false);
        setSelectedBundle(null);
        await refreshBundles();
      }
    } else {
      await refreshBundles();
    }
  }, [
    handleTotalClick,
    refreshBundles,
    selectedBundle,
    shouldRefreshAfterEdit,
  ]);

  if (loading && tableData.length === 0 && !error) return <Loader />;

  return (
    <AuthGuard>
      <Wrapper>
        <TableComponent
          type={formType}
          columns={columns}
          data={tableData}
          filterOptions={filterOptions}
          pagination_data={paginationState}
          operationsAllowed={operationsAllowed}
        />

        <Modal
          width="w-4/5"
          isVisible={isModalVisible}
          onClose={handleCloseModal}
        >
          {selectedBundle ? (
            <div className="space-y-4">
              <div className="flex flex-col gap-1">
                <h2 className="text-xl font-semibold text-gray-800">
                  {selectedBundle.title}
                </h2>
                <p className="text-gray-600">
                  Total Items:{" "}
                  <span className="font-semibold">
                    {Array.isArray(selectedBundle.response)
                      ? selectedBundle.response.length
                      : selectedBundle.totalItems}
                  </span>
                </p>
              </div>
              <ItemListTable
                row={selectedBundle}
                data={selectedBundle.response ?? []}
                onEdit={handleEditRequest}
                onDelete={handleDeleteRequest}
              />
            </div>
          ) : (
            <div className="py-12">
              <Loader />
            </div>
          )}
        </Modal>

        <Modal
          width="w-4/5"
          isVisible={editModalVisible}
          onClose={closeEditModal}
        >
          {editLoading && !editRecord ? (
            <div className="py-12">
              <Loader />
            </div>
          ) : editRecord ? (
            <FormRenderer
              data={editRecord}
              formType="Item Master Group"
              onClose={handleEditModalClose}
              setFilteredData={() => setShouldRefreshAfterEdit(true)}
            />
          ) : (
            <div className="py-12 text-center text-gray-500">
              Unable to load bundle details.
            </div>
          )}
        </Modal>

        <Modal
          isVisible={deleteModalVisible}
          onClose={() => {
            setDeleteModalVisible(false);
            setDeleteTarget(null);
          }}
        >
          <ConfirmationModal
            id={deleteTarget?._id}
            handleDelete={handleConfirmDelete}
            handleDeleteModal={() => {
              setDeleteModalVisible(false);
              setDeleteTarget(null);
            }}
          />
        </Modal>
      </Wrapper>
    </AuthGuard>
  );
};

export default Page;
