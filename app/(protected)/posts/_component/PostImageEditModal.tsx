"use client"

import { RotateCw } from "lucide-react";
import { useState } from "react";
import Cropper, { Area } from "react-easy-crop";

interface PostImageEditModalProps {
    imageSrc: string;                         // 편집할 사진 (내 컴퓨터 임시 주소)
    onApply: (file: File) => Promise<void>;   // 편집한 사진 파일 → 업로드 후 본문 사진 교체
    onClose: () => void;                      // 취소 / 바깥 클릭
}

type RatioKey = "original" | "1:1" | "4:3" | "16:9";
const RATIOS: { key: RatioKey; label: string }[] = [
    { key: "original", label: "원본" },
    { key: "1:1", label: "1:1" },
    { key: "4:3", label: "4:3" },
    { key: "16:9", label: "16:9" },
];
const MAX_SIDE = 2000; // 잘라 낸 사진의 긴 변 최대 크기 (5MB 넘지 않게)

// 1) 사진을 불러와서
// 2) 회전한 사진 전체를 canvas에 그린 뒤
// 3) 틀 안에 보이던 부분(pixels)만 새 canvas로 옮겨 jpg 파일로 만듦 (긴 변은 최대 2000px)
const editToFile = async (imageSrc: string, pixels: Area, rotation: number): Promise<File> => {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = imageSrc;
    });

    const rad = (rotation * Math.PI) / 180;
    const w = image.naturalWidth;
    const h = image.naturalHeight;
    const boxW = Math.abs(Math.cos(rad)) * w + Math.abs(Math.sin(rad)) * h;
    const boxH = Math.abs(Math.sin(rad)) * w + Math.abs(Math.cos(rad)) * h;

    const rotated = document.createElement("canvas");
    rotated.width = boxW;
    rotated.height = boxH;
    const rctx = rotated.getContext("2d");
    if (!rctx) throw new Error("사진을 편집하지 못했어요.");
    rctx.translate(boxW / 2, boxH / 2);
    rctx.rotate(rad);
    rctx.translate(-w / 2, -h / 2);
    rctx.drawImage(image, 0, 0);

    const scale = Math.min(1, MAX_SIDE / Math.max(pixels.width, pixels.height));
    const out = document.createElement("canvas");
    out.width = Math.round(pixels.width * scale);
    out.height = Math.round(pixels.height * scale);
    const ctx = out.getContext("2d");
    if (!ctx) throw new Error("사진을 편집하지 못했어요.");
    ctx.fillStyle = "#FFFFFF"; // 투명한 png도 jpg로 바꿀 때 검게 안 나오게
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(rotated, pixels.x, pixels.y, pixels.width, pixels.height, 0, 0, out.width, out.height);

    const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, "image/jpeg", 0.9));
    if (!blob) throw new Error("사진을 편집하지 못했어요.");
    return new File([blob], "post-image.jpg", { type: "image/jpeg" });
};

// 게시글 본문 사진 편집 팝업 (비율 선택 · 위치 이동 · 확대/축소 · 90도 회전 → 적용하면 새로 올려서 교체)
export default function PostImageEditModal({ imageSrc, onApply, onClose }: PostImageEditModalProps) {
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [rotation, setRotation] = useState(0);
    const [ratio, setRatio] = useState<RatioKey>("original");
    const [naturalRatio, setNaturalRatio] = useState(1); // 원본 가로/세로
    const [pixels, setPixels] = useState<Area | null>(null);
    const [working, setWorking] = useState(false);

    // 원본 비율은 90·270도로 돌리면 가로세로가 바뀜
    const sideways = rotation % 180 !== 0;
    const aspect =
        ratio === "1:1" ? 1
        : ratio === "4:3" ? 4 / 3
        : ratio === "16:9" ? 16 / 9
        : sideways ? 1 / naturalRatio : naturalRatio;

    const handleApply = async () => {
        if (!pixels) return;
        setWorking(true);
        try {
            await onApply(await editToFile(imageSrc, pixels, rotation));
        } catch (error) {
            window.alert(error instanceof Error ? error.message : "사진을 편집하지 못했어요.");
            setWorking(false);
        }
    };

    const chipClass = (active: boolean) =>
        `flex h-9 items-center rounded-full border px-4 text-[15px] font-semibold ${
            active ? "border-main-dark bg-main-dark text-white" : "border-line bg-white text-ink-700"
        }`;

    return (
        <div className="fixed inset-0 z-110 flex items-center justify-center bg-ink-900/50" onClick={working ? undefined : onClose}>
            <div data-lenis-prevent className="w-130 overflow-hidden rounded-[28px] bg-white" onClick={(e) => e.stopPropagation()}>
                <h2 className="py-5 text-center text-[24px] font-bold leading-[1.4] text-ink-900">사진 편집</h2>

                <div className="relative h-75 w-full bg-ink-900">
                    <Cropper
                        image={imageSrc}
                        crop={crop}
                        zoom={zoom}
                        rotation={rotation}
                        aspect={aspect}
                        showGrid
                        onCropChange={setCrop}
                        onZoomChange={setZoom}
                        onRotationChange={setRotation}
                        onCropComplete={(_, areaPixels) => setPixels(areaPixels)}
                        onMediaLoaded={(media) => setNaturalRatio(media.naturalWidth / media.naturalHeight)}
                    />
                </div>

                <div className="flex items-center justify-between px-9 pt-5">
                    <div className="flex gap-2">
                        {RATIOS.map((r) => (
                            <button key={r.key} type="button" onClick={() => setRatio(r.key)} className={chipClass(ratio === r.key)}>
                                {r.label}
                            </button>
                        ))}
                    </div>
                    <button
                        type="button"
                        onClick={() => setRotation((prev) => (prev + 90) % 360)}
                        title="오른쪽으로 90도 회전"
                        className="flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-[15px] font-semibold text-ink-700"
                    >
                        <RotateCw className="size-4" />
                        회전
                    </button>
                </div>

                <div className="flex items-center gap-4 px-9 pt-4">
                    <span className="text-[15px] text-ink-400">축소</span>
                    <input
                        type="range"
                        min={1}
                        max={3}
                        step={0.01}
                        value={zoom}
                        onChange={(e) => setZoom(Number(e.target.value))}
                        className="flex-1 accent-main-dark"
                    />
                    <span className="text-[15px] text-ink-400">확대</span>
                </div>

                <div className="flex justify-end gap-2.5 px-9 pb-7 pt-5">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={working}
                        className="flex h-12 items-center rounded-full border border-line bg-white px-6.5 text-lg font-semibold text-ink-700 disabled:opacity-60"
                    >
                        취소
                    </button>
                    <button
                        type="button"
                        onClick={handleApply}
                        disabled={!pixels || working}
                        className="flex h-12 items-center rounded-full bg-main-dark px-6.5 text-lg font-bold text-white disabled:opacity-60"
                    >
                        {working ? "올리는 중..." : "적용"}
                    </button>
                </div>
            </div>
        </div>
    );
}
