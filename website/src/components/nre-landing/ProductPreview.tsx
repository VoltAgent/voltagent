import { ArrowsPointingOutIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { useEffect, useRef, useState } from "react";
import type { TabData } from "../feature-showcase/mock-data";
import "./preview.css";

export function ProductPreview({ tab }: { tab: TabData }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [frames, setFrames] = useState([tab]);
  const current = frames[frames.length - 1];
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (current === tab || !tab.image) return;
    // Keep the previous frame painted while the next PNG loads and decodes.
    let cancelled = false;
    const image = new Image();
    image.src = tab.image;
    image.decode().then(
      () => {
        if (!cancelled) setFrames([current, tab]);
      },
      () => {
        if (!cancelled) setFailed(true);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [current, tab]);

  return (
    <div className="nre-showcase__media">
      <button
        type="button"
        className="nre-preview"
        aria-haspopup="dialog"
        aria-label={`Expand ${tab.label} preview`}
        aria-busy={current !== tab && !failed}
        disabled={current !== tab}
        onClick={() => dialog.current?.showModal()}
      >
        {frames.map((frame) => (
          <img
            key={frame.id}
            src={frame.image}
            alt={frame === current ? `${frame.label} in VoltAgent` : ""}
            loading={frames.length === 1 ? "lazy" : "eager"}
            draggable={false}
          />
        ))}
        {failed ? (
          <span className="nre-preview__error">Preview unavailable</span>
        ) : (
          <ArrowsPointingOutIcon className="nre-preview__expand" />
        )}
      </button>
      <dialog
        ref={dialog}
        className="nre-preview-dialog"
        aria-label={`${tab.label} preview`}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <button type="button" aria-label="Close preview" onClick={() => dialog.current?.close()}>
          <XMarkIcon width={22} />
        </button>
        <div className="nre-preview-dialog__scroll">
          <img src={current.image} alt={`${current.label} in VoltAgent`} loading="lazy" />
        </div>
      </dialog>
    </div>
  );
}
