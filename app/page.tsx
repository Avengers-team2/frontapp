"use client"

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { EffectFade, Autoplay, Navigation, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperType } from "swiper";


import { RiseLine, playRise } from "@/components/common/SlideRise";
import 'swiper/css';
import 'swiper/css/effect-fade';



const slideData = [
    { 
        id: 1, 
        video: "/assets/videos/intro/main01.mp4",
        badge: "LOCATION ANALYSIS · DATA INSIGHT", 
        title1: '이곳에서,',
        title2: '시작해도 괜찮을까요?',
        sub: "유동인구부터 경쟁업체, 임대료까지. 창업 전 필요한 상권 정보를 한눈에 확인하세요."
    },
    { 
        id: 2, 
        video: "/assets/videos/intro/main02.mp4",
        badge: "STABILITY FIRST", 
        title1: '잘 팔리는 곳보다',
        title2: '오래 버틸 곳',
        sub: "매출 가능성부터 폐업 위험까지, 창업의 지속 가능성을 살펴보세요."
    },
    { 
        id: 3, 
        video: "/assets/videos/intro/main03.mp4",
        badge: "SEOUL · 25 DISTRICTS · PUBLIC DATA", 
        title1: '창업',
        title2: '데이터로 먼저',
        sub: "데이터 기반 상권 분석으로 더 나은 창업을 준비하세요."
    },
];
// 활성 슬라이드의 영상을 처음부터 재생
const playActiveVideo = (swiper: SwiperType) => {
    const video = swiper.slides[swiper.activeIndex]?.querySelector("video");
    if (!video) return;
    video.currentTime = 0;
    video.play().catch(() => {});
};

// 비활성 슬라이드의 영상은 정지
const pauseInactiveVideos = (swiper: SwiperType) => {
    swiper.slides.forEach((slide, i) => {
        if (i !== swiper.activeIndex) slide.querySelector("video")?.pause();
    });
};

// 지금 슬라이드의 글은 올라오고, 방금 지나간 슬라이드의 글은 위로 빠진다
const riseSlides = (swiper: SwiperType) => {
    swiper.slides.forEach((slide, i) => {
        if (i === swiper.activeIndex) playRise(slide, "in");
        else if (i === swiper.previousIndex) playRise(slide, "out");
    });
};

const ERROR_ID = "main-hero-search-error";

export default function Slide() {
    const router = useRouter();
    const swiperRef = useRef<SwiperType | null>(null);
    const [mounted, setMounted] = useState(false);
    const [address, setAddress] = useState("");
    const [showError, setShowError] = useState(false);
    const showErrorRef = useRef(false);

    const updateError = (value: boolean) => {
        showErrorRef.current = value;
        setShowError(value);
    };

    // 체크시작 → 상권분석 입력 화면으로. 주소를 적었으면 검색창에 넣을 수 있게 함께 보낸다
    const handleCheck = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const value = address.trim();
        if (!value) {
            updateError(true);
            swiperRef.current?.autoplay.stop();
            e.currentTarget.querySelector("input")?.focus();
            return;
        }
        router.push(`/analysis?address=${encodeURIComponent(value)}`);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setAddress(e.target.value);
        if (e.target.value.length > 0 && showErrorRef.current) {
            updateError(false);
            swiperRef.current?.autoplay.start();
        }
    };

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) return null;
    return (
        <div className="h-screen overflow-hidden">
            <style>{`
                @keyframes main-tip-in {
                    from { opacity: 0; transform: translateY(-4px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .main-tip { animation: main-tip-in 200ms ease-out; }
                @media (prefers-reduced-motion: reduce) { .main-tip { animation: none; } }
            `}</style>
            <div className="h-full">
                <Swiper
                    onSwiper={(swiper) => (swiperRef.current = swiper)}
                    onInit={(swiper) => {
                        pauseInactiveVideos(swiper);
                        playActiveVideo(swiper);
                        riseSlides(swiper);
                    }}
                    onSlideChange={() => updateError(false)}
                    onSlideChangeTransitionStart={(swiper) => {
                        playActiveVideo(swiper);
                        riseSlides(swiper);
                    }}
                    onSlideChangeTransitionEnd={(swiper) => pauseInactiveVideos(swiper)}
                    autoplay={{
                        delay: 5000,
                        disableOnInteraction: false,
                    }}
                    loop={true}
                    spaceBetween={30}
                    effect={'fade'}
                    navigation={false}
                    pagination={false}
                    modules={[EffectFade, Navigation, Pagination, Autoplay]}
                    className="mySwiper h-full"
                    allowTouchMove={false}

                >
                    {slideData.map((slide) => (
                        <SwiperSlide key={slide.id}>
                            {({ isActive }) => (<>
                            <video muted loop playsInline preload="auto" className="absolute inset-0 w-full h-full object-cover">
                                <source src={slide.video} type="video/mp4" />
                            </video>

                            {/* 글자 뒤 어두운 그라데이션: 영상의 밝은 부분과 잘린 가장자리를 가린다 */}
                            <div
                                aria-hidden
                                className="absolute inset-0 z-[5]"
                                style={{
                                    backgroundImage:
                                        "linear-gradient(to right, rgba(7,13,26,0.92) 0%, rgba(7,13,26,0.7) 45%, rgba(7,13,26,0.15) 80%), linear-gradient(to top, rgba(7,13,26,0.5) 0%, rgba(7,13,26,0) 40%)",
                                }}
                            />

                            <div className="absolute inset-0 z-10 flex items-center justify-center px-[5%]">
                                <div className="w-full max-w-[1440px] flex flex-col gap-5">
                                    <RiseLine>
                                        <p className="text-[12px] text-[#7FE9DA]">{slide.badge}</p>
                                    </RiseLine>
                                    <div className="text-[#fff] text-[72px] font-extrabold  leading-[1.2]">
                                        <RiseLine>{slide.title1}</RiseLine>
                                        <RiseLine className="text-[#5EF0DC]">{slide.title2}</RiseLine>
                                    </div>
                                    <RiseLine>
                                        <p className="text-[#C9D3E1] font-regular">{slide.sub}</p>
                                    </RiseLine>

                                    {/* RiseLine 의 overflow-hidden 에 말풍선이 잘리지 않게, 말풍선은 RiseLine 바깥(래퍼 기준)에 둔다 */}
                                    <div className="relative w-[560px]">
                                        <RiseLine>
                                            <form
                                                onSubmit={handleCheck}
                                                // 입력칸이나 버튼을 쓰는 동안은 슬라이드를 멈춘다
                                                onFocus={() => swiperRef.current?.autoplay.stop()}
                                                onBlur={(e) => {
                                                    if (!e.currentTarget.contains(e.relatedTarget) && !showErrorRef.current) swiperRef.current?.autoplay.start();
                                                }}
                                                className={`flex items-center w-[560px] h-[64px] pl-[21px] pr-[9px] rounded-[14px] bg-black/35 border-[1px] ${showError ? "border-[#ff8a6b]" : "border-white/14"} backdrop-blur-[12px]`}>
                                                <input
                                                    type="text"
                                                    value={address}
                                                    onChange={handleChange}
                                                    aria-label="계약하려는 주소나 동네"
                                                    aria-invalid={showError}
                                                    aria-describedby={showError ? ERROR_ID : undefined}
                                                    className="flex-1 bg-transparent text-[16px] text-white placeholder:text-white outline-none"
                                                    placeholder="계약하려는 주소나 동네를 입력하세요"/>
                                                <button
                                                    type="submit"
                                                    className="w-[113px] h-[50px] rounded-[12px] bg-[#ffc875] font-bold text-[16px] text-[#1a1206] cursor-pointer transition-colors duration-300 hover:bg-[#ffb547] active:scale-[0.97]"
                                                >체크 시작</button>
                                            </form>
                                        </RiseLine>
                                        {showError && isActive && (
                                            <div
                                                id={ERROR_ID}
                                                role="alert"
                                                className="main-tip absolute top-[calc(100%+12px)] left-[12px] inline-flex items-center gap-[8px] h-[40px] px-[14px] rounded-[12px] bg-white text-[14px] leading-[20px] font-semibold text-[#13284a] shadow-[0_8px_24px_rgba(0,0,0,0.28)]"
                                            >
                                                <span aria-hidden="true" className="absolute -top-[5px] left-[22px] w-[10px] h-[10px] rotate-45 bg-white" />
                                                <span aria-hidden="true" className="relative flex items-center justify-center w-[18px] h-[18px] rounded-full bg-[#ff8a6b] text-[12px] leading-[18px] font-bold text-white">!</span>
                                                <span className="relative">계약하려는 주소나 동네를 먼저 입력해 주세요.</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                            </>)}
                        </SwiperSlide>
                    ))}
                </Swiper>
            </div>
        </div>
    );
}
