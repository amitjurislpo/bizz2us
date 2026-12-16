"use client";

import { useRouter } from "next/navigation";
import { useRef, useTransition } from "react";
import { notify } from "../../src/components/notify";
import { Avatar } from "./avatar";
import { removeAvatarAction, setAvatarAction } from "./profile-actions";

const SIZE = 256;

/** Crops to a centred square and shrinks to 256x256 JPEG so the picture stays tiny. */
async function toSmallJpeg(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no canvas");
  context.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    SIZE,
    SIZE,
  );
  return canvas.toDataURL("image/jpeg", 0.85);
}

/**
 * The profile circle with a small pencil on it. Clicking the pencil opens the file picker, so
 * there is no separate upload button. `allowRemove` adds a small "Remove photo" link underneath.
 */
export function EditableAvatar({
  name,
  image,
  size = 52,
  allowRemove = false,
}: {
  name: string;
  image: string | null;
  size?: number;
  allowRemove?: boolean;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();

  function choose(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
      notify({ error: "Choose a JPG, PNG or WebP picture under 10 MB." });
      return;
    }
    start(async () => {
      try {
        const result = await setAvatarAction(await toSmallJpeg(file));
        notify(result);
        router.refresh();
      } catch {
        notify({ error: "We could not read that picture." });
      }
    });
  }

  return (
    <div className="editable-avatar-wrap">
      <div
        className="editable-avatar"
        data-busy={pending ? "true" : "false"}
        style={{ width: size, height: size }}
      >
        <Avatar image={image} name={name} size={size} />
        <button
          aria-label={image ? "Change photo" : "Upload photo"}
          className="avatar-edit"
          disabled={pending}
          onClick={() => input.current?.click()}
          title={image ? "Change photo" : "Upload photo"}
          type="button"
        >
          <svg
            aria-hidden="true"
            fill="none"
            height="13"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
            width="13"
          >
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
        </button>
        <input
          accept="image/png,image/jpeg,image/webp"
          className="visually-hidden"
          data-testid="avatar-file"
          onChange={(event) => {
            choose(event.target.files?.[0]);
            event.target.value = "";
          }}
          ref={input}
          tabIndex={-1}
          type="file"
        />
      </div>
      {allowRemove && image ? (
        <button
          className="link-button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              notify(await removeAvatarAction());
              router.refresh();
            })
          }
          type="button"
        >
          Remove photo
        </button>
      ) : null}
    </div>
  );
}
