import { Patch, Put } from "./apiUtils";

/**
 * Role dropdown on the user tables. The backend creates/approves the role profile, notifies
 * the user and the app switches to the new role immediately.
 */
const updateUserRole = async (data: any): Promise<boolean> => {
  if (!data?._id) return false;
  const role = Array.isArray(data?.value) ? data.value.filter(Boolean).pop() : data?.value;
  if (!role) return false;
  try {
    const response: any = await Put(`/api/user/admin/${data._id}`, { role });
    return response?.success ?? false;
  } catch (error) {
    console.log("Error updating user role:", error);
    return false;
  }
};

const updateUserAdminStatus = async (
  scope: string,
  data: any
): Promise<boolean> => {
  if (!data?._id) return false;
  if (data?.field === "role") return updateUserRole(data);

  const nextStatus = Array.isArray(data?.status)
    ? data.status.filter(Boolean).pop()
    : Array.isArray(data?.value)
    ? data.value.filter(Boolean).pop()
    : data?.status ?? data?.value;

  const normalizedStatus =
    typeof nextStatus === "string" ? nextStatus.toLowerCase() : nextStatus;
  const payload = normalizedStatus ? { status: normalizedStatus } : data;

  try {
    const url = `/api/user/admin/${scope}/${data._id}`;
    const response: any = await Put(url, payload);
    return response?.success ?? false;
  } catch (error) {
    console.log(`Error updating ${scope} user status:`, error);
    return false;
  }
};

const updateEntityAdminStatus = async (
  entity: "brand" | "influencer" | "educator" | "videographer",
  scope: string,
  data: any
): Promise<boolean> => {
  if (!data?._id) return false;

  const nextStatus = Array.isArray(data?.status)
    ? data.status.filter(Boolean).pop()
    : Array.isArray(data?.value)
    ? data.value.filter(Boolean).pop()
    : data?.status ?? data?.value;

  const normalizedStatus =
    typeof nextStatus === "string" ? nextStatus.toLowerCase() : nextStatus;
  const payload = normalizedStatus ? { status: normalizedStatus } : data;

  try {
    const url = `/api/${entity}/admin/${scope}/${data._id}`;
    const response: any = await Put(url, payload);
    return response?.success ?? false;
  } catch (error) {
    console.log(`Error updating ${entity} ${scope} status:`, error);
    return false;
  }
};

const updateUserAdminDirect = async (data: any): Promise<boolean> => {
  if (!data?._id) return false;
  if (data?.field === "role") return updateUserRole(data);
  const nextStatus = Array.isArray(data?.status)
    ? data.status.filter(Boolean).pop()
    : Array.isArray(data?.value)
    ? data.value.filter(Boolean).pop()
    : data?.status ?? data?.value;

  const normalizedStatus =
    typeof nextStatus === "string" ? nextStatus.toLowerCase() : nextStatus;
  const payload = normalizedStatus ? { status: normalizedStatus } : data;

  try {
    const url = `/api/user/admin/${data._id}`;
    const response: any = await Put(url, payload);
    return response?.success ?? false;
  } catch (error) {
    console.log(`Error updating user status:`, error);
    return false;
  }
};

const updateEntityAdminDirect = async (
  entity: "brand" | "influencer" | "educator" | "videographer",
  data: any
): Promise<boolean> => {
  if (!data?._id) return false;
  const nextStatus = Array.isArray(data?.status)
    ? data.status.filter(Boolean).pop()
    : Array.isArray(data?.value)
    ? data.value.filter(Boolean).pop()
    : data?.status ?? data?.value;

  const normalizedStatus =
    typeof nextStatus === "string" ? nextStatus.toLowerCase() : nextStatus;
  const payload = normalizedStatus ? { status: normalizedStatus } : data;

  try {
    const url = `/api/${entity}/admin/${data._id}`;
    const response: any = await Put(url, payload);
    return response?.success ?? false;
  } catch (error) {
    console.log(`Error updating ${entity} status:`, error);
    return false;
  }
};

export const functionList: Record<string, (data: any) => Promise<boolean>> = {
  // Inline dropdowns on the Subscription Plans table. "status" switches the plan off
  // everywhere (app + website); "showOnWebsite" only affects the website pricing page.
  SubscriptionPlan: async (data: any) => {
    if (!data?._id || !data?.value) return false;
    const url = `/api/admin/subscription-plans/plans/${data._id}`;
    try {
      const response: any =
        data.field === "showOnWebsite"
          ? await Put(url, { showOnWebsite: data.value === "true" })
          : await Patch(`${url}/status`, { status: data.value });
      return response?.success ?? false;
    } catch (error) {
      console.log("Error updating subscription plan:", error);
      return false;
    }
  },

  Users: async (data: any) => {
    if (!data?._id) return false;
    try {
      const url = `/api/user/${data._id}`;
      const response: any = await Put(url, { status: data.status });
      return response?.success ?? false;
    } catch (error) {
      console.log("Error updating quotation status:", error);
      return false;
    }
  },

  Coupon: async (data: any) => {
    if (!data?._id) return false;
    try {
      const url = `/api/discount/${data._id}`;
      const response: any = await Put(url, data);
      return response?.success ?? false;
    } catch (error) {
      console.log("Error updating quotation status:", error);
      return false;
    }
  },

  Product: async (data: any) => {
    if (!data?._id) return false;
    try {
      const url = `/api/product/${data._id}`;
      const response: any = await Put(url, data);
      return response?.success ?? false;
    } catch (error) {
      console.log("Error updating quotation status:", error);
      return false;
    }
  },

  Banner: async (data: any) => {
    if (!data?._id) return false;
    try {
      const url = `/api/banner/${data._id}`;
      const response: any = await Put(url, data);
      return response?.success ?? false;
    } catch (error) {
      console.log("Error updating quotation status:", error);
      return false;
    }
  },

  Category: async (data: any) => {
    if (!data?._id) return false;
    try {
      const url = `/api/product-category/${data._id}`;
      const response: any = await Put(url, data);
      return response?.success ?? false;
    } catch (error) {
      console.log("Error updating quotation status:", error);
      return false;
    }
  },

  "Dispatch Record": async (data: any) => {
    const recordId = data?._id || data?.id;
    const rawValue = Array.isArray(data?.value) ? data.value : [data?.value];
    const nextStatus = rawValue.filter(Boolean).pop();
    if (!recordId || !nextStatus) return false;
    try {
      const response: any = await Patch(`/api/dispatch/${recordId}/status`, {
        status: nextStatus,
      });
      return response?.success ?? false;
    } catch (error) {
      console.log("Error updating dispatch status:", error);
      return false;
    }
  },

  "Pending Dispatch": async (data: any) => {
    const recordId = data?._id || data?.id;
    const rawValue = Array.isArray(data?.value) ? data.value : [data?.value];
    const nextStatus = rawValue.filter(Boolean).pop();
    if (!recordId || !nextStatus) return false;
    try {
      const response: any = await Patch(`/api/dispatch/${recordId}/status`, {
        status: nextStatus,
      });
      return response?.success ?? false;
    } catch (error) {
      console.log("Error updating dispatch status:", error);
      return false;
    }
  },
  "Cancelled Dispatch": async (data: any) => {
    const recordId = data?._id || data?.id;
    const rawValue = Array.isArray(data?.value) ? data.value : [data?.value];
    const nextStatus = rawValue.filter(Boolean).pop();
    if (!recordId || !nextStatus) return false;
    try {
      const response: any = await Patch(`/api/dispatch/${recordId}/status`, {
        status: nextStatus,
      });
      return response?.success ?? false;
    } catch (error) {
      console.log("Error updating dispatch status:", error);
      return false;
    }
  },
  "Active User": async (data: any) => updateUserAdminStatus("active", data),
  User_inactive: async (data: any) => updateUserAdminStatus("inactive", data),
  User_suspended: async (data: any) => updateUserAdminStatus("suspended", data),
  User_pending_verification: async (data: any) =>
    updateUserAdminStatus("pending_verification", data),
  User_admin: async (data: any) => updateUserAdminDirect(data),
  Brand_approved: async (data: any) =>
    updateEntityAdminStatus("brand", "approved", data),
  Brand_Pending: async (data: any) =>
    updateEntityAdminStatus("brand", "pending", data),
  Brand_pending: async (data: any) =>
    updateEntityAdminStatus("brand", "pending", data),
  Brand_rejected: async (data: any) =>
    updateEntityAdminStatus("brand", "rejected", data),
  Brand_suspended: async (data: any) =>
    updateEntityAdminStatus("brand", "suspended", data),
  Brand_admin: async (data: any) => updateEntityAdminDirect("brand", data),
  Influencer_approved: async (data: any) =>
    updateEntityAdminStatus("influencer", "approved", data),
  Influencer_pending: async (data: any) =>
    updateEntityAdminStatus("influencer", "pending", data),
  Influencer_rejected: async (data: any) =>
    updateEntityAdminStatus("influencer", "rejected", data),
  Influencer_suspended: async (data: any) =>
    updateEntityAdminStatus("influencer", "suspended", data),
  Influencer_admin: async (data: any) =>
    updateEntityAdminDirect("influencer", data),
  Videographer_approved: async (data: any) =>
    updateEntityAdminStatus("videographer", "approved", data),
  Videographer_pending: async (data: any) =>
    updateEntityAdminStatus("videographer", "pending", data),
  Videographer_rejected: async (data: any) =>
    updateEntityAdminStatus("videographer", "rejected", data),
  Videographer_suspended: async (data: any) =>
    updateEntityAdminStatus("videographer", "suspended", data),
  Videographer_admin: async (data: any) =>
    updateEntityAdminDirect("videographer", data),
  Educator_approved: async (data: any) =>
    updateEntityAdminStatus("educator", "approved", data),
  Educator_pending: async (data: any) =>
    updateEntityAdminStatus("educator", "pending", data),
  Educator_rejected: async (data: any) =>
    updateEntityAdminStatus("educator", "rejected", data),
  Educator_suspended: async (data: any) =>
    updateEntityAdminStatus("educator", "suspended", data),
  Educator_admin: async (data: any) =>
    updateEntityAdminDirect("educator", data),
  Campaigns: async (data: any) => {
    if (!data?._id) return false;
    const nextStatus = Array.isArray(data?.status)
      ? data.status.filter(Boolean).pop()
      : Array.isArray(data?.value)
      ? data.value.filter(Boolean).pop()
      : data?.status ?? data?.value;
    const normalizedStatus =
      typeof nextStatus === "string" ? nextStatus.toLowerCase() : nextStatus;
    if (!normalizedStatus) return false;
    try {
      const url = `/api/campaigns/${data._id}/status`;
      const response: any = await Put(url, { status: normalizedStatus });
      return response?.success ?? false;
    } catch (error) {
      console.log("Error updating campaign status:", error);
      return false;
    }
  },
  Campaign_active: async (data: any) => functionList.Campaigns(data),
  Campaign_pending: async (data: any) => functionList.Campaigns(data),
  Campaign_completed: async (data: any) => functionList.Campaigns(data),
  Campaign_cancelled: async (data: any) => functionList.Campaigns(data),
  Campaign_draft: async (data: any) => functionList.Campaigns(data),
};
