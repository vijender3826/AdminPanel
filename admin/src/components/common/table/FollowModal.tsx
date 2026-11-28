import React from "react";
import { FaUserCircle } from "react-icons/fa";

const FollowModal = ({ data }: { data: any[] }) => {
    const users = Array.isArray(data) ? data : [];
  if (!users || users.length === 0) {
    return (
      <div className="p-4 text-center text-gray-500">
        No users found.
      </div>
    );
  }

  return (
    <div className="p-4 max-h-96 overflow-y-auto">
      {data.map((user, index) => (
        <div
          key={index}
          className="flex items-center gap-3 p-2 border-b last:border-none"
        >
          {/* Avatar with react-icon */}
          <FaUserCircle className="text-3xl text-gray-600" />

          {/* User Info */}
          <div>
            <p className="font-medium text-gray-800">{user.name || "Unknown User"}</p>
            <p className="text-sm text-gray-500">{user.email || "No email"}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default FollowModal;
