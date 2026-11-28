import axios from "axios";

const SHIPROCKET_API = "https://apiv2.shiprocket.in/v1/external";
const SHIPROCKET_EMAIL = process.env.SHIPROCKET_EMAIL || "";
const SHIPROCKET_PASSWORD = process.env.SHIPROCKET_PASSWORD || "";

const isConfigured = () => Boolean(SHIPROCKET_EMAIL && SHIPROCKET_PASSWORD);

export class ShiprocketService {
  static async authenticate() {
    if (!isConfigured())
      return {
        success: false,
        token: null,
        message: "Shiprocket not configured",
      };
    const resp = await axios.post(`${SHIPROCKET_API}/auth/login`, {
      email: SHIPROCKET_EMAIL,
      password: SHIPROCKET_PASSWORD,
    });
    return { success: true, token: resp.data?.token };
  }

  static async createOrder(payload: any) {
    try {
      if (!isConfigured()) {
        return { success: false, message: "Shiprocket not configured" };
      }
      const auth = await this.authenticate();
      if (!auth.success || !auth.token) {
        return { success: false, message: "Shiprocket auth failed" };
      }

      const resp = await axios.post(
        `${SHIPROCKET_API}/orders/create/adhoc`,
        payload,
        {
          headers: { Authorization: `Bearer ${auth.token}` },
        }
      );

      return { success: true, data: resp.data };
    } catch (err: any) {
      return {
        success: false,
        message: err?.response?.data?.message || err.message,
      };
    }
  }
}
