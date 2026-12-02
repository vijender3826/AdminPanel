"use client";

import Link from "next/link";
import Modal from "../Modal";
import { useState } from "react";
import DataPreview from "./DataPreview";
import { endpoints } from "@/data/endpoints";
import { Delete, Fetch } from "@/hooks/apiUtils";
import VisitResponseModal from "../VisitResponseModal";
import { FiEdit2, FiExternalLink, FiEye, FiMapPin, FiTrash2 } from "react-icons/fi";
import { FaTruckLoading } from "react-icons/fa";
import ConfirmationModal from "@/components/crud/ConfirmationModal";

export enum Status {
  PENDING = "Pending",
  ASSIGNED = "Assigned",
  COMPLETED = "Completed",
  CANCELLED = "Cancelled",
  IN_PROGRESS = "In Progress",
}

interface RowData {
  _id: string;
  name: string;
  status: string;
  assignedTo: any;
  orderId?: string;
}

interface OperationsAllowed {
  update?: boolean;
  delete?: boolean;
  viewStock?: boolean;
}

interface ActionsProps {
  row: RowData;
  type: keyof typeof endpoints;
  setData: (data: any) => void;
  setFilteredData: (data: any) => void;
  setPaginate: (pagination: any) => void;
  setFormConfig: (value: string) => void;
  operationsAllowed: OperationsAllowed | any;
  setIsModalVisible: (isVisible: boolean) => void;
  fetchFilteredData?: (params?: any) => Promise<void>;
}

const resolveEndpoint = (type: keyof typeof endpoints) => {
  if (typeof type === "string" && type.startsWith("Campaign_")) {
    return endpoints["Campaigns"]?.url;
  }
  return endpoints[type]?.url;
};

const buildRecordEndpoint = (type: keyof typeof endpoints, id: string) => {
  const endpoint = resolveEndpoint(type);
  if (!endpoint) return "";

  if (type === "Campaign Assignments") {
    return `${endpoint}/${id}`;
  }

  // Remove '/all' from endpoint if present (for Web CMS and other list endpoints)
  const baseEndpoint = endpoint.endsWith("/all") ? endpoint.slice(0, -4) : endpoint;
  return `${baseEndpoint}/${id}`;
};

const Actions: React.FC<ActionsProps> = ({
  row,
  type,
  setData,
  setPaginate,
  setFilteredData,
  setIsModalVisible,
  setFormConfig,
  fetchFilteredData,
  operationsAllowed,
}) => {
  const [viewData, setViewData] = useState<any>({});
  const [showViewModal, setShowViewModal] = useState<boolean>(false);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [selectIdForDeletion, setSelectIdForDeletion] = useState<string>("");
  const isOrderType = type === "Order";
  const isDispatchType =
    type === "Dispatch Record" || type === "Pending Dispatch";
  const networkProfileRoutes: Record<string, string> = {
    "Sales Persons": "/dashboard/sales-network/sales-persons",
    Distributors: "/dashboard/sales-network/distributors",
    Dealers: "/dashboard/sales-network/dealers",
    Consumers: "/dashboard/sales-network/consumers",
    Carpenters: "/dashboard/sales-network/carpenters",
    "Workshop Owners": "/dashboard/sales-network/workshop-owners",
    Distributor: "/dashboard/sales-network/distributors",
    Dealer: "/dashboard/sales-network/dealers",
    Consumer: "/dashboard/sales-network/consumers",
    Carpenter: "/dashboard/sales-network/carpenters",
    "Workshop Owner": "/dashboard/sales-network/workshop-owners",
  };
  const profileRoute = networkProfileRoutes[type];

  const [visitDetailsId, setVisitDetailsId] = useState<string>("");
  const [showVisitModal, setShowVisitModal] = useState(false);

  const handleEdit = async (id?: string) => {
    if (!id) return;

    if (isDispatchType) {
      setData({
        orderId: (row as any)?.orderId,
        dispatchId: id,
        mode: "edit",
        afterSubmit: async () => {
          try {
            await fetchFilteredData?.({});
          } catch (error) {
            console.log("Failed to refresh dispatch list:", error);
          }
        },
      });
      setFormConfig("Split Dispatch");
      setIsModalVisible(true);
      return;
    }

    try {
      const recordEndpoint = buildRecordEndpoint(type, id);
      if (!recordEndpoint) return;
      const response: any = await Fetch(recordEndpoint, {}, 5000, true);
      if (
        response?.success &&
        (response?.data?._id ||
          response?.data?.question?._id ||
          response?.data?.result?._id)
      ) {
        setData(response.data?.result ? response.data?.result : response.data);
      } else setData(row);
    } catch (error) {
      console.log("Handle Edit", error);
      setData(row);
    } finally {
      setIsModalVisible(true);
    }
  };

  const handleView = async (id?: string) => {
    if (!id) return;

    if (type === "Reward Wallets") {
      setViewData(row);
      setShowViewModal(true);
      return;
    }

    try {
      const recordEndpoint = buildRecordEndpoint(type, id);
      if (!recordEndpoint) return;
      const response: any = await Fetch(recordEndpoint, {}, 5000, true);
      if (
        response?.success &&
        (response?.data?._id || response?.data?.result?._id)
      ) {
        setViewData(
          response.data?.result ? response.data?.result : response.data
        );
      } else setViewData(row);
    } catch (error) {
      console.log("Handle Edit", error);
      setViewData(row);
    } finally {
      setShowViewModal(true);
    }
  };

  const handleVisitDetails = (id?: string) => {
    if (!id) return;
    setVisitDetailsId(id);
    setShowVisitModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!id) return;

    try {
      setSelectIdForDeletion(id);
      if (!showDeleteModal) return setShowDeleteModal(true);

      const deleteEndpoint = resolveEndpoint(type);
      const fetchEndpoint = resolveEndpoint(type);

      if (deleteEndpoint && fetchEndpoint) {
        const recordEndpoint = buildRecordEndpoint(type, id);
        await Delete(recordEndpoint);
        const response: any = await Fetch(fetchEndpoint, {}, 5000, true, false);

        if (response?.success) {
          setShowDeleteModal(false);
          setFilteredData(response?.data?.result);
          setPaginate(response?.data?.pagination);
        } else window.location.reload();
      }
    } catch (error) {
      console.log("Handle Delete", error);
    }
  };

  const handleDeleteModal = () => {
    setShowDeleteModal(false);
  };
  const normalizedStatus =
    typeof row.status === "string" ? row.status.toLowerCase() : "";
  const canEdit =
    operationsAllowed?.update &&
    (isOrderType
      ? normalizedStatus === "pending"
      : isDispatchType
      ? normalizedStatus === "pending"
      : true);
  const canDelete =
    operationsAllowed?.delete &&
    (isOrderType
      ? normalizedStatus === "pending"
      : isDispatchType
      ? normalizedStatus === "pending"
      : true);

  const handleSplitDispatch = (id?: string) => {
    if (!id) return;
    setData({
      orderId: id,
      mode: "create",
      afterSubmit: async () => {
        try {
          await fetchFilteredData?.({});
        } catch (error) {
          console.log("Failed to refresh data after dispatch creation:", error);
        }
      },
    });
    setFormConfig("Split Dispatch");
    setIsModalVisible(true);
  };

  return (
    <>
      <Modal isVisible={showDeleteModal} onClose={handleDeleteModal}>
        <ConfirmationModal
          id={selectIdForDeletion}
          handleDelete={handleDelete}
          handleDeleteModal={handleDeleteModal}
        />
      </Modal>
      <Modal
        width="w-[95%] max-w-5xl"
        hidePadding
        isVisible={showViewModal}
        onClose={() => setShowViewModal(false)}
      >
        <DataPreview data={viewData} />
      </Modal>
      <VisitResponseModal
        visitId={visitDetailsId}
        isVisible={showVisitModal}
        onClose={() => setShowVisitModal(false)}
      />
      {profileRoute && (
        <Link
          href={`${profileRoute}/${row._id}`}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface-3 hover:text-indigo-500"
          title="Open profile"
        >
          <FiExternalLink />
        </Link>
      )}
      {isOrderType && (
        <button
          onClick={() => handleSplitDispatch(row._id)}
          className="flex items-center gap-1 h-fit my-auto rounded-md border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-600 transition hover:bg-emerald-500 hover:text-white"
        >
          <FaTruckLoading className="text-sm" />
          Convert
        </button>
      )}
      {type === "Daily Visit" && (
        <button
          onClick={() => handleVisitDetails(row._id)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface-3 hover:text-cyan-500"
          title="View visit responses"
        >
          <FiMapPin />
        </button>
      )}
      {canEdit && (
        <button
          onClick={() => handleEdit(row._id)}
          title="Edit"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface-3 hover:text-sky-500"
        >
          <FiEdit2 size={15} />
        </button>
      )}
      {!operationsAllowed?.hidePreview && (
        <button
          onClick={() => handleView(row._id)}
          title="View details"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface-3 hover:text-accent"
        >
          <FiEye size={16} />
        </button>
      )}
      {canDelete && (
        <button
          onClick={() => handleDelete(row._id)}
          title="Delete"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface-3 hover:text-rose-500"
        >
          <FiTrash2 size={15} />
        </button>
      )}
    </>
  );
};

export default Actions;
