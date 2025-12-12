import { Xendit } from "xendit-node";

const secretKey = process.env.XENDIT_SECRET_KEY;

if (!secretKey || secretKey === "your_xendit_developemnt_key" || secretKey === "your_xendit_api_key") {
  console.warn("⚠️  XENDIT_SECRET_KEY is not configured properly. Please set a valid Xendit API key in .env file");
}

const xenditClient = new Xendit({
  secretKey: secretKey || "",
});

const invoiceApi = xenditClient.Invoice;

export { xenditClient, invoiceApi };
export default xenditClient;
