"use client"

import { useEffect, useRef, useState } from "react";
import { EffectFade, Autoplay, Navigation, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperType } from "swiper";


import { RiseLine, playRise } from "@/components/common/SlideRise";
import HeroWidget from "@/app/_components/hero/HeroWidget";
import HeroSearch from "@/app/(public)/about/_components/hero/HeroSearch";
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

export default function Slide() {
    const swiperRef = useRef<SwiperType | null>(null);
    const [mounted, setMounted] = useState(false);
    // 입력칸은 슬라이드마다 있지만 입력값과 오류 상태는 하나를 같이 쓴다
    const [address, setAddress] = useState("");
    const [showError, setShowError] = useState(false);
    const showErrorRef = useRef(false);

    const updateError = (value: boolean) => {
        showErrorRef.current = value;
        setShowError(value);
    };

    // 오류 말풍선이 뜨면 슬라이드를 멈추고, 입력하며 오류가 사라지면 다시 돌린다
    const handleErrorChange = (shown: boolean) => {
        const wasShown = showErrorRef.current;
        updateError(shown);
        if (shown) swiperRef.current?.autoplay.stop();
        else if (wasShown) swiperRef.current?.autoplay.start();
    };

    // 입력칸이나 버튼을 쓰는 동안은 슬라이드를 멈추고, 나가면 (오류가 없을 때) 다시 돌린다
    const handleFocusChange = (focused: boolean) => {
        if (focused) swiperRef.current?.autoplay.stop();
        else if (!showErrorRef.current) swiperRef.current?.autoplay.start();
    };

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) return null;
    return (
        <div className="relative h-screen overflow-hidden">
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

                            <HeroWidget slideId={slide.id} active={isActive} />

                            <div className="absolute inset-0 z-10 flex items-center justify-center px-[5%]">
                                <div className="w-full max-w-[1440px] flex flex-col gap-5">
                                    <RiseLine>
                                        <p className="text-[14px] text-[#7FE9DA]">{slide.badge}</p>
                                    </RiseLine>
                                    <div className="text-[#fff] text-[72px] font-extrabold  leading-[1.2]">
                                        <RiseLine>{slide.title1}</RiseLine>
                                        <RiseLine className="text-[#5EF0DC]">{slide.title2}</RiseLine>
                                    </div>
                                    <RiseLine>
                                        <p className="text-[18px] text-[#C9D3E1] font-regular">{slide.sub}</p>
                                    </RiseLine>

                                    {/* 서비스 소개 페이지와 같은 입력칸. 입력칸 줄은 RiseLine 안에 두고, 말풍선은 밖에 둔다 */}
                                    <div className="mt-4">
                                    <HeroSearch
                                        value={address}
                                        onValueChange={setAddress}
                                        showError={showError}
                                        onErrorChange={handleErrorChange}
                                        onFocusChange={handleFocusChange}
                                        active={isActive}
                                        wrap={(form) => <RiseLine>{form}</RiseLine>}
                                    />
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
