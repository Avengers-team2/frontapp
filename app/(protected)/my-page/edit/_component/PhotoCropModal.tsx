"use client"

import { useState } from "react";
import Cropper, { Area } from "react-easy-crop";

interface PhotoCropModalProps {
    imageSrc: string;                 // 고른 사진 (URL.createObjectURL)
    onApply: (file: File) => void;    // 잘라 낸 사진 파일 → 업로드
    onClose: () => void;              // 취소 / 바깥 클릭
}

const OUTPUT_SIZE = 400; // 잘라 낸 사진 크기 (400 x 400)

// 1) 사진을 불러와서
// 2) 동그라미 안에 보이던 부분(pixels)만 정사각형 canvas에 그리고
// 3) jpg 파일로 만들어 돌려줌
const cropToFile = async (imageSrc: string, pixels: Area): Promise<File> => {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = imageSrc;
    });

    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("사진을 자르지 못했어요.");

    ctx.fillStyle = "#FFFFFF"; // 투명한 png도 jpg로 바꿀 때 검게 안 나오게
    ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
    ctx.drawImage(image, pixels.x, pixels.y, pixels.width, pixels.height, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    if (!blob) throw new Error("사진을 자르지 못했어요.");
    return new File([blob], "profile.jpg", { type: "image/jpeg" });
};

// 프로필 사진 자르기 팝업 (드래그로 위치 이동, 슬라이더·휠로 확대/축소 → 적용하면 잘라서 업로드)
export default function PhotoCropModal({ imageSrc, onApply, onClose }: PhotoCropModalProps) {
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [pixels, setPixels] = useState<Area | null>(null);
    const [working, setWorking] = useState(false);

    const handleApply = async () => {
        if (!pixels) return;
        setWorking(true);
        try {
            onApply(await cropToFile(imageSrc, pixels));
        } catch (error) {
            window.alert(error instanceof Error ? error.message : "사진을 자르지 못했어요.");
            setWorking(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/50" onClick={onClose}>
            <div data-lenis-prevent className="w-110 overflow-hidden rounded-[28px] bg-white" onClick={(e) => e.stopPropagation()}>
                <h2 className="py-5 text-center text-[24px] font-bold leading-[1.4] text-ink-900">사진 자르기</h2>

                <div className="relative h-75 w-full bg-ink-900">
                    <Cropper
                        image={imageSrc}
                        crop={crop}
                        zoom={zoom}
                        aspect={1}
                        cropShape="round"
                        showGrid={false}
                        onCropChange={setCrop}
                        onZoomChange={setZoom}
                        onCropComplete={(_, areaPixels) => setPixels(areaPixels)}
                    />
                </div>

                <div className="flex items-center gap-4 px-9 pt-5">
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
                <p className="px-9 pt-2 text-[15px] leading-normal text-ink-400">사진을 끌어서 위치를 맞추고, 확대·축소로 크기를 조절해 주세요.</p>

                <div className="flex justify-end gap-2.5 px-9 pb-7 pt-5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex h-12 items-center rounded-full border border-line bg-white px-6.5 text-lg font-semibold text-ink-700"
                    >
                        취소
                    </button>
                    <button
                        type="button"
                        onClick={handleApply}
                        disabled={!pixels || working}
                        className="flex h-12 items-center rounded-full bg-main-dark px-6.5 text-lg font-bold text-white disabled:opacity-60"
                    >
                        {working ? "적용 중..." : "적용"}
                    </button>
                </div>
            </div>
        </div>
    );
}
