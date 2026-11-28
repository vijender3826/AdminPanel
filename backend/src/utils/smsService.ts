import axios from "axios";
import twilio from "twilio";
import { config } from "../config/config";

type SendSMSArgs = {
  to: string;
  message: string;
};

const normalizeGatewayNumber = (value: string) => {
  const digits = String(value || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  return digits;
};

const sendViaSMSGatewayHub = async (to: string, message: string) => {
  const apiKey = config.sms?.apiKey;
  const senderId = config.sms?.senderId;

  if (!apiKey || !senderId) {
    throw new Error("SMSGatewayHub credentials are not properly configured.");
  }

  const response = await axios.get(
    "https://www.smsgatewayhub.com/api/mt/SendSMS",
    {
      params: {
        APIKey: apiKey,
        senderid: senderId,
        channel: config.sms?.channel || "2",
        DCS: config.sms?.dcs || "0",
        flashsms: config.sms?.flashsms || "0",
        number: normalizeGatewayNumber(to),
        text: message.trim().slice(0, 500),
        route: config.sms?.route || "1",
        ...(config.sms?.entityId ? { EntityId: config.sms.entityId } : {}),
        ...(config.sms?.templateId
          ? { dlttemplateid: config.sms.templateId }
          : {}),
      },
      timeout: 15000,
    },
  );

  return response.data;
};

const sendViaTwilio = async (to: string, message: string) => {
  const sid = config.sms?.twilio?.sid;
  const authToken = config.sms?.twilio?.authToken;
  const fromPhone = config.sms?.twilio?.phoneNumber;

  if (!sid || !authToken || !fromPhone) {
    throw new Error("Twilio credentials are not properly configured.");
  }

  const client = twilio(sid, authToken);
  const response = await client.messages.create({
    body: message.trim().slice(0, 500),
    from: fromPhone,
    to,
  });

  return response;
};

export async function sendSMS({ to, message }: SendSMSArgs) {
  try {
    if (!to || !message) {
      throw new Error("Missing recipient phone number or message content.");
    }

    const provider = String(config.sms?.provider || "smsgatewayhub").toLowerCase();
    const sanitizedMessage = message.trim();

    const response =
      provider === "twilio"
        ? await sendViaTwilio(to, sanitizedMessage)
        : await sendViaSMSGatewayHub(to, sanitizedMessage);

    if (config.env === "development") {
      console.log("SMS sent", {
        provider,
        to,
        message: sanitizedMessage,
        response,
      });
    }

    return response;
  } catch (err: any) {
    const errorLog = {
      code: err?.code || "UNKNOWN",
      message: err?.response?.data || err?.message || "SMS Error",
      moreInfo: err?.moreInfo || err?.stack || "No additional info",
    };
    console.log("SMS Send Error:", errorLog);
    throw new Error(
      typeof errorLog.message === "string"
        ? `SMS sending failed: ${errorLog.message}`
        : "Something went wrong while sending SMS. Please try again later.",
    );
  }
}
