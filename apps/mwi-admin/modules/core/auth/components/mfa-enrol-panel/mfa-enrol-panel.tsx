"use client";

import {
  ActionIcon,
  Alert,
  Code,
  CopyButton,
  Group,
  Stack,
  Text,
  Tooltip,
} from "@peppermint/ui";
import { CheckIcon, CopySimpleIcon, WarningIcon } from "@peppermint/ui/icons";

import { QrCode } from "@/components";

import {
  MFA_BACKUP_CODES_AHEAD,
  MFA_BACKUP_CODES_AHEAD_SUPERADMIN,
  MFA_SECRET_ONE_SHOT,
} from "../../auth.constants";
import type { MfaEnrolPanelProps } from "./mfa-enrol-panel.types";

/** Large enough to scan from a phone held at arm's length, on either scheme. */
const QR_SIZE = 168;

/**
 * The enrolment secret, in the two forms somebody might use it.
 *
 * ## Both, not either
 *
 * §7: the `secret` and `otpauth_url` are *"returned only once — re-enrolling
 * generates a new secret and invalidates any prior pending one."* So this panel
 * is the only moment either value exists, and offering just the QR strands
 * anyone whose authenticator lives on the same machine as the browser — they
 * have no second device to point at the screen. The plain secret is not a
 * fallback for a broken camera; it is the desktop path.
 *
 * ## The QR is drawn, not fetched
 *
 * `@/components/QrCode` encodes the URI locally and draws it as `<rect>` cells
 * on the lattice — the same primitive every chart in this app is built from.
 *
 * It matters that it is **local**. A hosted QR service would mean putting a
 * **TOTP secret** in a URL to a third party, which hands them the second factor.
 * There is no version of that which is acceptable, however convenient.
 *
 * ## The warning is not boilerplate
 *
 * §9: *"MFA is TOTP-only, **no recovery/backup codes** (a deliberate concept
 * decision)."* Every other product with an authenticator hands out backup codes,
 * so their absence is not something anybody thinks to check — and the cost of
 * discovering it later is an account that needs another human, or in the owner's
 * case a server, to recover.
 *
 * It is stated here because here is the one moment the person is looking at a
 * secret they could still write down.
 *
 * ### Output contract
 *
 * It renders one record it was handed. Loading, empty, request-failed and the
 * rest belong to the page that fetched the enrollment.
 */
export function MfaEnrolPanel({
  enrollment,
  isSuperadmin,
}: MfaEnrolPanelProps) {
  return (
    <Stack gap="sm">
      <Alert
        color={isSuperadmin ? "red" : "ink"}
        icon={<WarningIcon size={16} />}
        p="xs"
        radius="sm"
        variant="light"
      >
        <Text inherit>
          {isSuperadmin
            ? MFA_BACKUP_CODES_AHEAD_SUPERADMIN
            : MFA_BACKUP_CODES_AHEAD}
        </Text>
      </Alert>

      <Group align="flex-start" gap="md" wrap="wrap">
        {/* White-grounded in both schemes, deliberately — see `QrCode`. The
            name says what scanning it *does*, because the drawing itself is
            opaque to anyone who cannot see it. */}
        <QrCode
          size={QR_SIZE}
          title="Scan to set up two-factor sign-in"
          value={enrollment.otpauth_url}
        />

        <Stack gap={6} style={{ flex: 1, minWidth: 220 }}>
          <Text fw={500} size="sm">
            Or enter this key by hand
          </Text>

          <Group gap={6} wrap="nowrap">
            {/* `Code`, not `Text`: it is a fixed-width token that gets
                transcribed character by character, and the grouping a mono face
                gives it is what makes that survivable. */}
            <Code style={{ flex: 1, wordBreak: "break-all" }}>
              {enrollment.secret}
            </Code>

            <CopyButton timeout={2000} value={enrollment.secret}>
              {({ copied, copy }) => (
                <Tooltip label={copied ? "Copied" : "Copy the key"} withArrow>
                  <ActionIcon
                    aria-label="Copy the setup key"
                    color={copied ? "ink" : "gray"}
                    onClick={copy}
                    variant="subtle"
                  >
                    {copied ? (
                      <CheckIcon size={14} />
                    ) : (
                      <CopySimpleIcon size={14} />
                    )}
                  </ActionIcon>
                </Tooltip>
              )}
            </CopyButton>
          </Group>

          <Text c="dimmed" size="xs">
            {MFA_SECRET_ONE_SHOT}
          </Text>

          {/* The third path, and the one that is easiest on a phone: opening
              the `otpauth://` link configures the authenticator directly, with
              no camera and no typing. It is last because it only works where
              the browser and the authenticator are on the same device — which
              is the minority case, and the wrong thing to lead with. */}
          <CopyButton timeout={2000} value={enrollment.otpauth_url}>
            {({ copied, copy }) => (
              <Text
                component="button"
                onClick={copy}
                size="xs"
                style={{
                  alignSelf: "flex-start",
                  background: "none",
                  border: 0,
                  cursor: "pointer",
                  padding: 0,
                  textDecoration: "underline",
                }}
                type="button"
              >
                {copied ? "Setup link copied" : "Copy the setup link instead"}
              </Text>
            )}
          </CopyButton>
        </Stack>
      </Group>
    </Stack>
  );
}
