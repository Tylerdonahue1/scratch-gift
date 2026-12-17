import { Body, Container, Head, Html, Preview, Text } from "@react-email/components";
import { render, toPlainText } from "@react-email/render";

export interface EmailProps {
  recipientFirstName?: string;
  giverName?: string;
  manageUrl?: string;
  giftUrl?: string;
  replayUrl?: string;
  totalLabel?: string;
  openLabel?: string;
  when?: string;
  device?: string;
  addonLabel?: string;
  refundLabel?: string;
  brandName?: string;
  howTo?: string;
  code?: string;
  pin?: string;
  note?: string;
}

interface Copy {
  subject: string;
  preview: string;
  lines: string[];
}

function who(props: EmailProps): string {
  return props.recipientFirstName || "they";
}

export function emailCopy(template: string, props: EmailProps): Copy {
  const name = who(props);
  switch (template) {
    case "receipt":
      return {
        subject: `${name}'s scratch is ready`,
        preview: "Your manage link and gift link",
        lines: [
          `${props.giverName ?? "You"} paid ${props.totalLabel ?? "the total"}.`,
          `${name}'s card is worth the amount you picked. The brand is the surprise.`,
          `Manage it: ${props.manageUrl ?? ""}`,
          `Gift link: ${props.giftUrl ?? ""}`,
          `Spoiler-free replay: ${props.replayUrl ?? ""}`,
          props.openLabel ?? "They can open it when you share the link.",
        ],
      };
    case "addons_ready":
      return {
        subject: `${name}'s extras are ready`,
        preview: "Previews are on the manage page",
        lines: [`The extras for ${name} finished.`, `Preview them here: ${props.manageUrl ?? ""}`],
      };
    case "addon_failed":
      return {
        subject: `One extra for ${name} couldn't be made`,
        preview: "We refunded that extra",
        lines: [
          `We couldn't finish ${props.addonLabel ?? "an extra"}.`,
          `We refunded ${props.refundLabel ?? "that part"}. The gift card still works.`,
          props.manageUrl ?? "",
        ],
      };
    case "time_to_send":
      return {
        subject: props.note ? `A change to ${name}'s gift` : `Time to send ${name}'s scratch`,
        preview: "The link is ready",
        lines: [props.note ?? `It's time. Send ${name} this link:`, props.giftUrl ?? "", props.manageUrl ?? ""],
      };
    case "not_opened":
      return {
        subject: `${name} hasn't scratched yet`,
        preview: "Still sealed",
        lines: [`${name} still hasn't opened it.`, props.giftUrl ?? ""],
      };
    case "opened":
      return {
        subject: `${name} opened it`,
        preview: "One update for this gift",
        lines: [
          `${name} opened it ${props.when ?? "just now"}${props.device ? ` on ${props.device}` : ""}.`,
          `Later updates stay on this page: ${props.manageUrl ?? ""}`,
        ],
      };
    case "reaction":
      return {
        subject: `${name} sent a reaction`,
        preview: "It's on the manage page",
        lines: [`${name} sent you a reaction.`, props.manageUrl ?? ""],
      };
    case "card_on_the_way":
      return {
        subject: `${name}'s card is on its way`,
        preview: "We're sorting out the card",
        lines: [`We're still getting ${name}'s card. You don't need to do anything.`, props.manageUrl ?? ""],
      };
    case "refunded":
      return {
        subject: `Refund for ${name}'s scratch`,
        preview: "The refund is confirmed",
        lines: [`We refunded ${props.refundLabel ?? "this gift"}.`, props.note ?? ""],
      };
    case "unopened_year":
      return {
        subject: `${name} still hasn't opened it`,
        preview: "It's been a year",
        lines: [`${name}'s scratch is still sealed after a year.`, `Resend or refund from ${props.manageUrl ?? "your manage link"}.`],
      };
    case "recipient_gift":
      return {
        subject: `${props.giverName ?? "Someone"} sent you something to scratch`,
        preview: "It's sealed until you scratch",
        lines: [`${props.giverName ?? "Someone"} sent you something to scratch.`, `Open it here: ${props.giftUrl ?? ""}`],
      };
    case "recipient_reminder":
      return {
        subject: "Your scratch is still sealed",
        preview: "Whenever you're ready",
        lines: [`Your scratch from ${props.giverName ?? "someone"} is still sealed.`, props.giftUrl ?? ""],
      };
    case "remind_me_open":
      return {
        subject: "It's open now",
        preview: "You asked us to remind you",
        lines: ["It's open now.", props.giftUrl ?? ""],
      };
    case "code_copy":
      return {
        subject: `Your ${props.brandName ?? "gift"} card`,
        preview: "The code you asked us to email",
        lines: [
          props.brandName ?? "Your card",
          props.code ?? "",
          props.pin ? `PIN ${props.pin}` : "",
          props.howTo ?? "",
        ].filter((line) => line.length > 0),
      };
    case "next_year":
      return {
        subject: `Send ${name} another scratch`,
        preview: "You asked for a reminder",
        lines: [`A year ago you sent ${name} a scratch.`, "Send another from your manage link.", props.manageUrl ?? "", "Unsubscribe from this reminder by ignoring it. We only send it because you opted in."],
      };
    case "admin_digest":
      return {
        subject: "Scratch Gift admin alert",
        preview: "Something needs a person",
        lines: [props.note ?? "An alert is waiting.", props.manageUrl ?? ""],
      };
    default:
      return { subject: "Scratch Gift", preview: "Scratch Gift", lines: ["Scratch Gift"] };
  }
}

export async function renderEmail(template: string, props: EmailProps): Promise<{ subject: string; html: string; text: string }> {
  const copy = emailCopy(template, props);
  const html = await render(
    <Html>
      <Head />
      <Preview>{copy.preview}</Preview>
      <Body style={{ backgroundColor: "#F5EEE3", color: "#16131C", fontFamily: "Georgia, serif" }}>
        <Container>
          {copy.lines.map((line, index) => (
            <Text key={`${template}-${index}`}>{line}</Text>
          ))}
        </Container>
      </Body>
    </Html>,
  );
  return { subject: copy.subject, html, text: toPlainText(html) };
}
