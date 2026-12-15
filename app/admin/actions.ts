"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { rpc } from "@/lib/db";
import { createSessionClient, supabaseConfigured } from "@/lib/db/supabase";
import {
  EMPTY_EVIDENCE,
  EMPTY_VIDEO,
  validateEvidence,
  validateVideo,
  type EvidenceErrors,
  type EvidenceValues,
  type VideoErrors,
  type VideoValues,
} from "@/lib/admin-validate";
import { startYearlyUpdate } from "@/lib/github";
import { publishErrorNotice } from "@/lib/publish-error";
import { lookupYouTube } from "@/lib/youtube";

const str = (fd: FormData, key: string) => {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
};

// ---------------------------------------------------------------- sign in and out

export interface SignInState {
  error?: string;
}

export async function signInAction(_prev: SignInState, fd: FormData): Promise<SignInState> {
  const email = str(fd, "email").trim();
  const password = str(fd, "password");
  if (!email || !password) return { error: "Enter your email and your password." };
  if (!supabaseConfigured()) return { error: "Sign-in is not set up on this server yet." };
  const supabase = await createSessionClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "The email or the password is not right." };
  redirect("/admin");
}

export async function signOutAction(): Promise<void> {
  if (supabaseConfigured()) {
    const supabase = await createSessionClient();
    await supabase.auth.signOut();
  }
  redirect("/admin/login");
}

// ---------------------------------------------------------------- videos

export interface VideoFormState {
  status: "idle" | "error" | "saved" | "looked_up";
  message?: string;
  errors: VideoErrors;
  values: VideoValues;
}

function readVideo(fd: FormData): VideoValues {
  return {
    id: str(fd, "id"),
    link: str(fd, "link"),
    title: str(fd, "title"),
    summary: str(fd, "summary"),
    thumbnailUrl: str(fd, "thumbnail_url"),
    episode: str(fd, "episode"),
    sortOrder: str(fd, "sort_order"),
    published: fd.get("published") === "on",
  };
}

export async function videoAction(_prev: VideoFormState, fd: FormData): Promise<VideoFormState> {
  await requireAdmin();
  const values = readVideo(fd);
  const intent = str(fd, "intent");

  if (intent === "lookup") {
    const found = await lookupYouTube(values.link);
    if (!found.ok) {
      return { status: "error", message: found.error, errors: { link: found.error }, values };
    }
    return {
      status: "looked_up",
      message: "Found the video. Check the title and the picture, then save.",
      errors: {},
      values: {
        ...values,
        title: found.value.title || values.title,
        thumbnailUrl: found.value.thumbnailUrl || values.thumbnailUrl,
      },
    };
  }

  const { errors, clean } = validateVideo(values);
  if (!clean) return { status: "error", message: "Please fix the items below.", errors, values };
  try {
    await rpc(
      "admin_save_video",
      {
        p_id: clean.id,
        p_youtube_id: clean.youtubeId,
        p_title: clean.title,
        p_summary: clean.summary,
        p_thumbnail_url: clean.thumbnailUrl,
        p_episode_number: clean.episode,
        p_sort_order: clean.sortOrder,
        p_is_published: clean.published,
      },
      { admin: true },
    );
  } catch (e) {
    const text = e instanceof Error ? e.message : "";
    const duplicate = /duplicate|unique/i.test(text);
    return {
      status: "error",
      message: duplicate ? "This video is already in the list. Edit that entry instead." : "The video could not be saved.",
      errors: duplicate ? { link: "This video is already in the list." } : {},
      values,
    };
  }
  revalidatePath("/admin");
  revalidatePath("/videos");
  // After editing, leave edit mode so the form goes back to "Add a video".
  if (clean.id) redirect("/admin?notice=video_updated#videos");
  return { status: "saved", message: clean.id ? "The video was updated." : "The video was added.", errors: {}, values: EMPTY_VIDEO };
}

export async function deleteVideoAction(fd: FormData): Promise<void> {
  await requireAdmin();
  const id = str(fd, "id");
  await rpc("admin_delete_video", { p_id: id }, { admin: true });
  redirect("/admin?notice=video_deleted#videos");
}

// ---------------------------------------------------------------- evidence items

export interface EvidenceFormState {
  status: "idle" | "error" | "saved";
  message?: string;
  errors: EvidenceErrors;
  values: EvidenceValues;
}

function readEvidence(fd: FormData): EvidenceValues {
  return {
    id: str(fd, "id"),
    itemType: str(fd, "item_type"),
    title: str(fd, "title"),
    summary: str(fd, "summary"),
    source: str(fd, "source"),
    sourceUrl: str(fd, "source_url"),
    publishedOn: str(fd, "published_on"),
    published: fd.get("published") === "on",
  };
}

export async function evidenceAction(_prev: EvidenceFormState, fd: FormData): Promise<EvidenceFormState> {
  await requireAdmin();
  const values = readEvidence(fd);
  const { errors, clean } = validateEvidence(values);
  if (!clean) return { status: "error", message: "Please fix the items below.", errors, values };
  try {
    await rpc(
      "admin_save_evidence",
      {
        p_id: clean.id,
        p_item_type: clean.itemType,
        p_title: clean.title,
        p_summary: clean.summary,
        p_source: clean.source,
        p_source_url: clean.sourceUrl,
        p_published_on: clean.publishedOn,
        p_is_published: clean.published,
      },
      { admin: true },
    );
  } catch {
    return { status: "error", message: "The item could not be saved.", errors: {}, values };
  }
  revalidatePath("/admin");
  revalidatePath("/evidence");
  if (clean.id) redirect("/admin?notice=evidence_updated#evidence");
  return { status: "saved", message: clean.id ? "The item was updated." : "The item was added.", errors: {}, values: EMPTY_EVIDENCE };
}

export async function deleteEvidenceAction(fd: FormData): Promise<void> {
  await requireAdmin();
  await rpc("admin_delete_evidence", { p_id: str(fd, "id") }, { admin: true });
  redirect("/admin?notice=evidence_deleted#evidence");
}

// ---------------------------------------------------------------- yearly Medicare data

export interface UpdateState {
  ok?: boolean;
  message?: string;
}

export async function startUpdateAction(_prev: UpdateState): Promise<UpdateState> {
  await requireAdmin();
  return await startYearlyUpdate();
}

export async function publishRunAction(fd: FormData): Promise<void> {
  await requireAdmin();
  const runId = str(fd, "run_id");
  let notice = "published";
  try {
    await rpc("admin_publish_run", { p_run_id: runId }, { admin: true });
  } catch (e) {
    notice = publishErrorNotice(e);
  }
  redirect(`/admin?notice=${notice}#data`);
}
