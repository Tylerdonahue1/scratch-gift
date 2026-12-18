"use client";

import { useMemo } from "react";
import { Elements, ExpressCheckoutElement, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";

function CardForm() {
  const stripe = useStripe();
  const elements = useElements();
  async function pay() {
    if (!stripe || !elements) return;
    await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: `${window.location.origin}/api/checkout/finalize` },
    });
  }
  return (
    <div className="stack">
      <ExpressCheckoutElement onConfirm={() => void pay()} />
      <PaymentElement />
      <button className="btn btn-block" type="button" onClick={() => void pay()}>
        Pay with card
      </button>
    </div>
  );
}

export function StripePay({ publishableKey, clientSecret }: { publishableKey: string; clientSecret: string }) {
  const stripe = useMemo(() => loadStripe(publishableKey), [publishableKey]);
  return (
    <Elements stripe={stripe} options={{ clientSecret }}>
      <CardForm />
    </Elements>
  );
}
