"use client";

import { Group, SimpleGrid, Stack, Text } from "@peppermint/ui";
import {
  EnvelopeSimpleIcon,
  IdentificationCardIcon,
  PhoneIcon,
  UserIcon,
} from "@peppermint/ui/icons";

import { PROFILE_READ_ONLY_NOTE } from "@/modules/core/auth";

import type { ProfileCardProps } from "./profile-card.types";

const ICON_SIZE = 13;

/**
 * Who you are, according to the server — and nothing you can do about it.
 *
 * ## This is text, not a disabled form
 *
 * `authenticate` §9: *"**No self-profile-edit endpoint.** `me` is read-only and
 * `users/<id>/*` is tier-below only, so a user cannot currently change their own
 * `email`/`phone`/`display_name` via the API — only a superadmin can. **This
 * bites harder since the tier removal: an admin can change nothing about their
 * own profile.**"*
 *
 * The tempting rendering is a form with greyed-out inputs and a disabled Save.
 * It is the wrong one. A disabled input says *"not right now"* — it implies a
 * state in which it would be enabled, and there is none; the endpoint does not
 * exist. It also costs the operator a hover, a click and a moment of doubt to
 * learn what one sentence tells them.
 *
 * So the values are read as text, and `PROFILE_READ_ONLY_NOTE` names **who can
 * change them**, which is the only actionable thing there is to say.
 *
 * ## Why `username` and the tier are here at all
 *
 * Neither is editable by anyone — §7: *"`username`, `authority_type`, and
 * account status are immutable"* even for a superadmin. They are on the card
 * because they answer a question the operator genuinely has: *which account am I
 * signed in as, and what can it do?* On a screen about securing an account, the
 * identity of that account is the first fact, not a detail.
 *
 * ### Output contract
 *
 * **Read-only is the whole of it** — that is this component's job. It renders a
 * record it was handed; loading, empty and request-failed belong to the page
 * that fetched it. Permission-denied is N/A: it is always your own account.
 */
export function ProfileCard({ user }: ProfileCardProps) {
  return (
    <Stack gap="sm">
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm" verticalSpacing="xs">
        <Field
          icon={<UserIcon aria-hidden size={ICON_SIZE} />}
          label="Name"
          value={user.display_name || user.full_name}
        />
        <Field
          icon={<IdentificationCardIcon aria-hidden size={ICON_SIZE} />}
          label="Username"
          value={user.username}
          // Mono, because it is a credential that gets typed and read aloud —
          // the one value on this card where character shapes matter.
          variant="mono"
        />
        <Field
          icon={<EnvelopeSimpleIcon aria-hidden size={ICON_SIZE} />}
          label="Email"
          value={user.email}
        />
        <Field
          icon={<PhoneIcon aria-hidden size={ICON_SIZE} />}
          label="Phone"
          value={user.phone}
        />
      </SimpleGrid>

      <Text c="dimmed" size="xs">
        {PROFILE_READ_ONLY_NOTE}
      </Text>
    </Stack>
  );
}

/**
 * One label and its value.
 *
 * An em dash for an empty value rather than a blank: `phone` is an **empty
 * string, not null**, when unset (§4), and an empty cell reads as a rendering
 * fault where a dash reads as "nothing here".
 */
function Field({
  icon,
  label,
  value,
  variant,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  variant?: "mono";
}) {
  return (
    <Stack gap={2}>
      <Group gap={4} wrap="nowrap">
        <Text c="dimmed" span style={{ lineHeight: 0 }}>
          {icon}
        </Text>
        <Text c="dimmed" size="xs" tt="uppercase">
          {label}
        </Text>
      </Group>
      <Text ff={variant === "mono" ? "var(--font-mono)" : undefined} size="sm">
        {value || "—"}
      </Text>
    </Stack>
  );
}
