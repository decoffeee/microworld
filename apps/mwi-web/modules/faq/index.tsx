"use client";

import { useEffect, useState } from "react";
import {
  Accordion,
  Group,
  Skeleton,
  Stack,
  Text,
  useHash,
} from "@peppermint/ui";

import { LoadError } from "@/components/LoadError";
import { Markdown } from "@/components/Markdown";
import { Reveal } from "@/components/Reveal";
import { Section, SectionHeading } from "@/components/Section";
import { SPACING, TYPE } from "@/config/theme/tokens";
import { useStoreContact } from "@/modules/company";
import { useFaq, type FaqGroup } from "@/modules/content";

const SKELETON_ROWS = 6;

/** The item id in a `#<id>` hash; a malformed escape is just no anchor. */
function anchorId(hash: string) {
  try {
    return decodeURIComponent(hash.replace(/^#/, ""));
  } catch {
    return "";
  }
}

function FaqSkeleton() {
  return (
    <Stack gap="xs" aria-busy="true" aria-label="Loading questions">
      {Array.from({ length: SKELETON_ROWS }, (_, idx) => (
        <Skeleton key={idx} h={48} />
      ))}
    </Stack>
  );
}

function FaqEmpty() {
  const contact = useStoreContact();
  const reachUs = [contact.phones[0], contact.email]
    .filter(Boolean)
    .join(" · ");

  return (
    <Stack gap="xs" py="xl">
      <Text c="dimmed">No questions yet.</Text>
      {reachUs && (
        <Text size="sm" c="dimmed">
          Ask us directly: {reachUs}
        </Text>
      )}
    </Stack>
  );
}

/**
 * One topic: its heading, then its questions. An item's `id` is its anchor, so
 * `/faq#<id>` opens and scrolls to that answer — adding it to what is already
 * open, without closing anything.
 */
function FaqTopic({
  group,
  openId,
  index,
}: {
  group: FaqGroup;
  openId: string;
  index: number;
}) {
  const hasItem = (id: string) => group.items.some((item) => item.id === id);
  const [opened, setOpened] = useState<string[]>(() =>
    hasItem(openId) ? [openId] : [],
  );
  const [seenId, setSeenId] = useState(openId);
  if (seenId !== openId) {
    setSeenId(openId);
    if (hasItem(openId) && !opened.includes(openId)) {
      setOpened([...opened, openId]);
    }
  }

  return (
    <Stack gap="md">
      {group.topic && <SectionHeading title={group.topic} />}
      <Reveal index={index}>
        <Accordion multiple value={opened} onChange={setOpened}>
          {group.items.map((item) => (
            <Accordion.Item key={item.id} value={item.id} id={item.id}>
              <Accordion.Control>{item.question}</Accordion.Control>
              <Accordion.Panel>
                <Markdown>{item.answer}</Markdown>
              </Accordion.Panel>
            </Accordion.Item>
          ))}
        </Accordion>
      </Reveal>
    </Stack>
  );
}

export function ModuleFaq() {
  const { data: groups, isLoading, isError, refetch, isFetching } = useFaq();
  const [hash] = useHash();

  const openId = anchorId(hash);

  // The answers arrive after the browser's own jump to the anchor, so scroll
  // once they are on the page.
  useEffect(() => {
    if (!groups || !openId) return;
    document.getElementById(openId)?.scrollIntoView({ block: "start" });
  }, [groups, openId]);

  return (
    <Section variant="page">
      <Stack gap={SPACING.blockMy}>
        <Group justify="space-between" align="flex-end" py={SPACING.headerPy}>
          <Text component="h1" m={0} fz={TYPE.pageTitle} fw={700}>
            frequently asked
          </Text>
          <Text
            c="brand.8"
            fz={TYPE.pageTitle}
            fw={700}
            opacity={0.2}
            visibleFrom="lg"
          >
            questions.
          </Text>
        </Group>

        {isLoading && <FaqSkeleton />}

        {isError && !groups && (
          <LoadError
            message="We couldn't load the questions."
            onRetry={() => refetch()}
            retrying={isFetching}
          />
        )}

        {groups && groups.length === 0 && <FaqEmpty />}

        {groups && groups.length > 0 && (
          <Stack gap={SPACING.stackGap}>
            {groups.map((group, idx) => (
              <FaqTopic
                key={group.topic || "untopiced"}
                group={group}
                openId={openId}
                index={idx}
              />
            ))}
          </Stack>
        )}
      </Stack>
    </Section>
  );
}
