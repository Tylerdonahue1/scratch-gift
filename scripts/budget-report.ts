import { getEnv } from "../src/config/env";

const env = getEnv();
console.log(
  JSON.stringify(
    {
      falCapCents: env.spendCapFalCents,
      perJobCapCents: env.falPerJobCapCents,
      renderMode: env.renderMode,
      falLive: env.falLive,
      note: "Live fal spend is summed from spend_ledger where mode is live. Mock renders do not count.",
    },
    null,
    2,
  ),
);
