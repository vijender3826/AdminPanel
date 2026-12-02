import {
  IoMailOutline,
  IoLogOutOutline,
  IoPersonCircleSharp,
} from "react-icons/io5";
import dayjs from "dayjs";
import Image from "next/image";
import { useState } from "react";
import Modal from "./common/Modal";
import LogoutModal from "./crud/LogoutModal";
import { useAuth } from "@/context/AuthContext";
import { RiShieldCheckLine } from "react-icons/ri";
import { MdOutlineArrowDropDown } from "react-icons/md";
import { FaUserShield, FaRegClock } from "react-icons/fa";
import { HiOutlineBuildingOffice2 } from "react-icons/hi2";

const Profile = () => {
  const { user, logout } = useAuth();
  const [logoutModal, setLogoutModal] = useState(false);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Active":
        return "bg-green-100 text-green-700";
      case "Inactive":
        return "bg-gray-100 text-gray-700";
      case "Suspended":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <div className="group relative inline-block">
      {/* Logout Modal */}
      <Modal isVisible={logoutModal} onClose={() => setLogoutModal(false)}>
        <LogoutModal
          handleDelete={logout}
          handleDeleteModal={() => setLogoutModal(false)}
        />
      </Modal>

      {/* Profile Button */}
      <button className="flex items-center gap-1.5 rounded-xl border border-line bg-surface-2 py-1 pl-1 pr-2 text-content">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand text-xs font-bold uppercase text-white">
          {(user?.username || user?.firstName || user?.email || "A").toString().charAt(0)}
        </span>
        <span className="hidden max-w-[120px] truncate text-sm font-semibold md:block">
          {user?.username || user?.firstName || "Admin"}
        </span>
        {/* {user?.profileImage ? (
          <Image
            width={100}
            height={100}
            alt="Profile"
            src={user.profileImage}
            className="w-8 h-8 rounded-full object-cover border-2 border-white"
          />
        ) : (
          <span
            className={`w-8 h-8 flex justify-center items-center rounded-full bg-white ${isDarkMode ? "text-iconBlack" : "text-primary"
              } font-bold text-sm`}
          >
            {getInitials(user?.firstName, user?.lastName)}
          </span>
        )} */}
        <MdOutlineArrowDropDown className="text-lg" />
      </button>

      {/* Dropdown Card */}
      <div
        className="absolute right-0 pt-2 w-72 z-50 hidden group-hover:block"
      >
        <div className="rounded-2xl border border-line bg-surface shadow-pop overflow-hidden text-content">
        {/* Header */}
        <div className="border-b border-line p-4 flex gap-3 items-center">
          {user?.profileImage ? (
            <Image
              width={100}
              height={100}
              alt="Profile"
              src={user.profileImage}
              className="w-12 h-12 rounded-full object-cover border"
            />
          ) : (
            <IoPersonCircleSharp className="text-4xl text-iconBlack" />
          )}
          <div className="flex flex-col">
            <span className="font-semibold text-sm">
              {user?.firstName} {user?.lastName}
            </span>
            <span className="text-sm text-gray-500 flex items-center gap-1">
              <IoMailOutline className="text-sm" /> {user?.email}
            </span>
            <span className="flex gap-2 mt-1">
              <span className="flex items-center gap-1 text-[11px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">
                <FaUserShield className="text-sm" />
                {user?.role?.name}
              </span>
              {user?.department && (
                <span className="flex items-center gap-1 text-[11px] bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">
                  <HiOutlineBuildingOffice2 className="text-sm" />
                  {user.department.name}
                </span>
              )}
            </span>
          </div>
        </div>

        {/* Status & Meta */}
        <div className="p-3 space-y-2 text-sm">
          <div className="flex justify-between items-center">
            <span className="font-medium">Status:</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${getStatusColor(
                user?.status || "Inactive"
              )}`}
            >
              {user?.status}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="flex items-center gap-1">
              <FaRegClock className="text-sm" /> Last Login:
            </span>
            <span>
              {user?.lastLogin
                ? dayjs(user.lastLogin).format("DD MMM YYYY, HH:mm")
                : "Never"}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="flex items-center gap-1">
              <RiShieldCheckLine className="text-sm" /> 2FA:
            </span>
            <span>{user?.twoFactorAuth ? "Enabled" : "Disabled"}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="border-t border-line">
          <button
            onClick={() => setLogoutModal(true)}
            className="flex items-center w-full gap-3 px-4 py-2 text-sm text-left text-red-600 font-bold hover:bg-surface-2 transition-colors"
          >
            <IoLogOutOutline className="text-lg text-red-600" />
            Sign out
          </button>
        </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
