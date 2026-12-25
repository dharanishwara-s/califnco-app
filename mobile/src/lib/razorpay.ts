import RazorpayCheckout, {
  type RazorpaySuccessResponse,
} from "react-native-razorpay";

export async function openRazorpayCheckout(params: {
  keyId: string;
  razorpayOrderId: string;
  amountPaise: number;
  orderId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
}): Promise<RazorpaySuccessResponse> {
  if (!params.keyId || !params.razorpayOrderId || !params.amountPaise) {
    throw new Error(
      `[RAZORPAY_DEBUG] Missing required Razorpay params: keyId=${Boolean(
        params.keyId
      )}, order_id=${Boolean(params.razorpayOrderId)}, amount=${params.amountPaise}`
    );
  }
  if (!RazorpayCheckout || typeof RazorpayCheckout.open !== "function") {
    throw new Error(
      "[RAZORPAY_DEBUG] RazorpayCheckout native module is unavailable in this build. Rebuild Android dev client."
    );
  }

  const options = {
    name: "Califnco Water Purifiers",
    description: `Payment for ${params.orderId}`,
    key: params.keyId,
    amount: params.amountPaise,
    currency: "INR",
    order_id: params.razorpayOrderId,
    prefill: {
      name: params.userName || "Customer",
      email: params.userEmail || "",
      contact: params.userPhone || "",
    },
    theme: {
      color: "#0284c7",
    },
  };

  console.log("[RAZORPAY_DEBUG] Opening RazorpayCheckout.open with:", {
    keyPrefix: params.keyId.slice(0, 12),
    amount: options.amount,
    currency: options.currency,
    order_id: options.order_id,
    hasPrefillEmail: Boolean(options.prefill.email),
    hasPrefillContact: Boolean(options.prefill.contact),
  });

  return RazorpayCheckout.open(options);
}
