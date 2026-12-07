"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
import { locateAreas, type AreaLocateItem, type KakaoPoint, type StoreItem } from "@/api/analysis/analysis.api";
import { loadKakaoSdk, type PlacePoint } from "@/lib/kakaoMap";

// 상권 폴리곤 스타일. 색·투명도를 바꾸려면 여기만 고치면 된다.
const POLYGON_STYLE = {
  fillColor: "#7FD8CC",
  fillOpacity: 0.45,
  strokeColor: "#0B7468",
  strokeStyle: "dash",
  strokeWeight: 3,
  strokeOpacity: 1,
};
// 여러 상권이 같이 보일 때 선택되지 않은 상권은 연하게
const POLYGON_DIM_STYLE = { ...POLYGON_STYLE, fillOpacity: 0.12, strokeOpacity: 0.6, strokeWeight: 2 };

// 상권이 아닌 위치를 검색했을 때 주변을 대충 둘러 보여주는 원
const AROUND_RADIUS_M = 300;
const AROUND_STYLE = {
  strokeColor: "#64748B",
  strokeStyle: "dash",
  strokeWeight: 2,
  strokeOpacity: 0.8,
  fillColor: "#64748B",
  fillOpacity: 0.1,
};

// 대체 상권 (선택한 상권에 데이터가 없어 대신 계산한 상권): 주황색
const ALT_POLYGON_STYLE = {
  fillColor: "#FFC08A",
  fillOpacity: 0.35,
  strokeColor: "#F59A5A",
  strokeStyle: "dash",
  strokeWeight: 3,
  strokeOpacity: 1,
};
const NO_AREAS: AreaLocateItem[] = [];

// 폴리곤 위에 올렸을 때 상권 이름 툴팁 (주변 상권 호버 글자표와 같은 모양, 상권 중심에 띄운다)
function setTip(ref: { current: any }, kakao: any, map: any, text: string, lat: number, lng: number) {
  ref.current?.setMap(null);
  const el = document.createElement("div");
  el.className = "pointer-events-none whitespace-nowrap rounded-md bg-white/95 px-2 py-1 text-[14px] font-bold text-ink-800 shadow ring-1 ring-line";
  el.textContent = text; // textContent 로 넣어 HTML 로 해석되지 않게 한다
  ref.current = new kakao.maps.CustomOverlay({ map, position: new kakao.maps.LatLng(lat, lng), content: el, yAnchor: 0.5, zIndex: 6 });
}
function clearTip(ref: { current: any }) {
  ref.current?.setMap(null);
  ref.current = null;
}

// 마우스를 올린 자리의 상권 범위를 회색으로 잠깐 보여 준다 (확인용. 분석 대상으로 고르지 않는다)
const HOVER_STYLE = {
  fillColor: "#9CA3AF",
  fillOpacity: 0.28,
  strokeColor: "#6B7280",
  strokeStyle: "solid",
  strokeWeight: 2,
  strokeOpacity: 0.85,
};
const HOVER_DELAY_MS = 50; // 멈춘 뒤 이만큼 있다가 조회 (너무 짧으면 지나가는 것마다 요청이 간다)

// ── 점포 마커 ──
// 일반 점포는 검은 점(흰 테두리 + 바깥 링), 프랜차이즈는 주황 헤일로 + 주황 마름모로 구분한다. 크기는 줌과 상관없이 px 고정.
const STORE_COLORS = { same: "#111111", franchise: "#FF6A13", mine: "#0B1B33" };
// 점포가 이만큼 이상이면 가까운 것끼리 묶어서 보여준다
const CLUSTER_FROM = 30;

const svgUri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
// 호버하면 마커가 둥실 떠오르고(점 · 다이아몬드) 뒤의 원이 천천히 커졌다 작아진다. 평소에는 움직이지 않는다.
const FLOAT = (dy: number, dur: number) =>
  `<animateTransform attributeName="transform" type="translate" values="0 0;0 -${dy};0 0" dur="${dur}s" repeatCount="indefinite"/>`;
const PULSE = `<animateTransform attributeName="transform" type="scale" values="0.9;1.04;0.9" dur="2.4s" repeatCount="indefinite"/>`;
const FILTER_SAME = `<defs><filter id="s" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#000" flood-opacity=".4"/></filter></defs>`;
const FILTER_DIAMOND = `<defs><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#000" flood-opacity=".45"/></filter></defs>`;

// 일반 점포: 검은 점 (흰 테두리 + 바깥 링)
function sameSvg(hover: boolean): string {
  const c = STORE_COLORS.same;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32">${FILTER_SAME}<g transform="translate(16 16)"><g filter="url(#s)"><g>${hover ? FLOAT(3, 1.2) : ""}<circle r="12" fill="${c}"/><circle r="10" fill="#fff"/><circle r="6" fill="${c}"/></g></g></g></svg>`;
}

// 프랜차이즈: 주황 헤일로 + 주황 마름모. mine 이면 가운데 진한 점을 더한다.
function franchiseSvg(hover: boolean, mine: boolean): string {
  const halo = `<g transform="translate(26 26)"><circle r="25" fill="rgba(255,106,19,.28)" stroke="rgba(255,106,19,.7)" stroke-width="2">${hover ? PULSE : ""}</circle></g>`;
  const dot = mine ? `<circle r="4" fill="${STORE_COLORS.mine}"/>` : "";
  const diamond = `<g transform="translate(26 26)"><g>${hover ? FLOAT(4, 1.6) : ""}<g filter="url(#f)"><rect x="-12.5" y="-12.5" width="25" height="25" rx="3" fill="${STORE_COLORS.franchise}" stroke="#fff" stroke-width="3" transform="rotate(45)"/></g>${dot}</g></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="52" height="52">${FILTER_DIAMOND}${halo}${diamond}</svg>`;
}

const STORE_ICONS = {
  same: { src: svgUri(sameSvg(false)), hoverSrc: svgUri(sameSvg(true)), size: 32 },
  franchise: { src: svgUri(franchiseSvg(false, false)), hoverSrc: svgUri(franchiseSvg(true, false)), size: 52 },
  mine: { src: svgUri(franchiseSvg(false, true)), hoverSrc: svgUri(franchiseSvg(true, true)), size: 52 },
};

// 마커를 누르면 뜨는 설명 카드. 점포 이름 같은 글자는 textContent 로만 넣어서 HTML 로 해석되지 않게 한다.
function buildStoreCard(store: StoreItem, onClose: () => void): HTMLElement {
  const card = document.createElement("div");
  card.className = "w-60 rounded-xl bg-white p-3 text-[14px] text-ink-700 shadow-lg ring-1 ring-line";

  const head = document.createElement("div");
  head.className = "flex items-start justify-between gap-2";
  const title = document.createElement("b");
  title.className = "text-sm font-bold text-ink-900";
  title.textContent = [store.name, store.branch].filter(Boolean).join(" ");
  const close = document.createElement("button");
  close.type = "button";
  close.setAttribute("aria-label", "닫기");
  close.className = "shrink-0 cursor-pointer text-ink-400 hover:text-ink-900";
  close.textContent = "✕";
  close.addEventListener("click", onClose);
  head.append(title, close);
  card.append(head);

  const lines: string[] = [];
  if (store.brand) lines.push(`브랜드 ${store.brand}${store.is_my_brand ? " (내 브랜드)" : ""}`);
  const floor = store.floor == null || store.floor === "" ? "" : /^-?\d+$/.test(String(store.floor)) ? `${store.floor}층` : String(store.floor);
  const meta = [store.category, floor].filter(Boolean).join(" · ");
  if (meta) lines.push(meta);
  if (store.address) lines.push(store.address);
  lines.forEach((text) => {
    const p = document.createElement("p");
    p.className = "mt-1 leading-relaxed";
    p.textContent = text;
    card.append(p);
  });
  return card;
}

type StoreGroups = { same: StoreItem[]; franchise: StoreItem[] };

// 점(lat, lng)이 고리 안에 있는지 (ray casting)
function pointInRing(ring: KakaoPoint[], lat: number, lng: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i];
    const b = ring[j];
    if (a.lat > lat !== b.lat > lat && lng < ((b.lng - a.lng) * (lat - a.lat)) / (b.lat - a.lat) + a.lng) inside = !inside;
  }
  return inside;
}
const inArea = (area: AreaLocateItem, lat: number, lng: number) =>
  area.kakao_polygons.some((rings) => !!rings[0] && pointInRing(rings[0], lat, lng));

type Props = {
  point: PlacePoint | null; // 검색한 위치 (마커)
  showAround?: boolean; // 검색한 위치 주변을 원으로 표시 (상권 밖일 때)
  areas: AreaLocateItem[]; // 그릴 상권들
  selectedCode: string | null; // 강조할 상권
  onSelect?: (code: string) => void; // 폴리곤 클릭
  stores?: StoreGroups | null; // 선택 업종의 점포 (일반 · 프랜차이즈)
  altAreas?: AreaLocateItem[]; // 대체 상권 (주황색으로 그린다)
  focus?: { lat: number; lng: number } | null; // 있으면 이 위치로 지도 중심을 옮긴다
};

type Drawn = { code: string; polygons: any[] };

export default function KakaoMap({ point, showAround = false, areas, selectedCode, onSelect, stores, altAreas = NO_AREAS, focus = null }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const circleRef = useRef<any>(null);
  const drawnRef = useRef<Drawn[]>([]);
  const storeMarkersRef = useRef<any[]>([]);
  const clustererRef = useRef<any>(null);
  const storeCardRef = useRef<any>(null);
  const onSelectRef = useRef(onSelect);
  const [ready, setReady] = useState(false);
  const areasRef = useRef<AreaLocateItem[]>(areas);
  const selectedRef = useRef<string | null>(selectedCode);
  const hoverPolyRef = useRef<any[]>([]);
  const hoverShownRef = useRef<AreaLocateItem | null>(null);
  const hoverLabelRef = useRef<any>(null);
  const hoverCacheRef = useRef<Map<string, AreaLocateItem>>(new Map());
  const altDrawnRef = useRef<any[]>([]);
  const tipRef = useRef<any>(null);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // 지도 생성
  useEffect(() => {
    let alive = true;
    loadKakaoSdk().then((kakao) => {
      if (!alive || !containerRef.current || mapRef.current) return;
      mapRef.current = new kakao.maps.Map(containerRef.current, {
        center: new kakao.maps.LatLng(37.5244, 127.0236),
        level: 3,
      });
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  // 검색 위치/상권이 바뀌면 이전 것을 지우고 새로 그린다
  useEffect(() => {
    if (!ready) return;
    const kakao = window.kakao;
    const map = mapRef.current;

    markerRef.current?.setMap(null);
    markerRef.current = null;
    circleRef.current?.setMap(null);
    circleRef.current = null;
    drawnRef.current.forEach((d) => d.polygons.forEach((p) => p.setMap(null)));
    drawnRef.current = [];
    clearTip(tipRef);

    const bounds = new kakao.maps.LatLngBounds();

    if (point) {
      const pos = new kakao.maps.LatLng(point.lat, point.lng);
      markerRef.current = new kakao.maps.Marker({ position: pos, map });
      bounds.extend(pos);

      if (showAround) {
        circleRef.current = new kakao.maps.Circle({ map, center: pos, radius: AROUND_RADIUS_M, ...AROUND_STYLE });
        const cb = circleRef.current.getBounds();
        bounds.extend(cb.getSouthWest());
        bounds.extend(cb.getNorthEast());
      }
    }

    areas.forEach((area) => {
      const polygons = area.kakao_polygons.map((rings) => {
        // 고리 배열을 그대로 path 로: 첫 번째가 바깥, 나머지는 구멍
        const path = rings.map((ring) => ring.map((p) => new kakao.maps.LatLng(p.lat, p.lng)));
        path[0].forEach((latlng: any) => bounds.extend(latlng));
        const polygon = new kakao.maps.Polygon({
          map,
          path,
          ...POLYGON_DIM_STYLE,
        });
        kakao.maps.event.addListener(polygon, "click", () => onSelectRef.current?.(area.code));
        kakao.maps.event.addListener(polygon, "mouseover", () => setTip(tipRef, kakao, map, area.name, area.center_lat, area.center_lng));
        kakao.maps.event.addListener(polygon, "mouseout", () => clearTip(tipRef));
        return polygon;
      });
      drawnRef.current.push({ code: area.code, polygons });
    });

    // 대체 상권(주황)과 선택 상권(파랑)이 함께 보이도록 두 영역과 계산 상권 중심을 모두 담는다
    altAreas.forEach((area) =>
      area.kakao_polygons.forEach((rings) => rings[0]?.forEach((p) => bounds.extend(new kakao.maps.LatLng(p.lat, p.lng)))),
    );
    if (focus) bounds.extend(new kakao.maps.LatLng(focus.lat, focus.lng));
    // 오른쪽 결과 패널(lg 이상, 약 500px)에 가려지지 않도록 오른쪽 여백을 둔다
    const padRight = (containerRef.current?.clientWidth ?? 0) >= 1024 ? 520 : 40;
    if (areas.length > 0 || altAreas.length > 0 || focus || (point && showAround)) map.setBounds(bounds, 60, padRight, 60, 60);
    else if (point) {
      map.setCenter(new kakao.maps.LatLng(point.lat, point.lng));
      map.setLevel(4);
    }
  }, [ready, point, showAround, areas, focus, altAreas]);

  // 대체 상권 폴리곤 (주황색)
  useEffect(() => {
    if (!ready) return;
    const kakao = window.kakao;
    const map = mapRef.current;
    altDrawnRef.current.forEach((p) => p.setMap(null));
    altDrawnRef.current = altAreas.flatMap((area) =>
      area.kakao_polygons.map((rings) => {
        const polygon = new kakao.maps.Polygon({
          map,
          path: rings.map((ring) => ring.map((p) => new kakao.maps.LatLng(p.lat, p.lng))),
          ...ALT_POLYGON_STYLE,
        });
        kakao.maps.event.addListener(polygon, "mouseover", () => setTip(tipRef, kakao, map, area.name, area.center_lat, area.center_lng));
        kakao.maps.event.addListener(polygon, "mouseout", () => clearTip(tipRef));
        return polygon;
      }),
    );
    return () => {
      altDrawnRef.current.forEach((p) => p.setMap(null));
      altDrawnRef.current = [];
      clearTip(tipRef);
    };
  }, [ready, altAreas]);

  useEffect(() => {
    areasRef.current = areas;
    selectedRef.current = selectedCode;
  }, [areas, selectedCode]);

  // 마우스 호버: 멈춘 자리의 상권 범위를 회색으로 보여 준다. 데이터가 없는 상권도 포함한다.
  useEffect(() => {
    if (!ready) return;
    const kakao = window.kakao;
    const map = mapRef.current;
    const container = containerRef.current;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const clearHover = () => {
      hoverPolyRef.current.forEach((p) => p.setMap(null));
      hoverPolyRef.current = [];
      hoverLabelRef.current?.setMap(null);
      hoverLabelRef.current = null;
      hoverShownRef.current = null;
    };
    const showOrClear = (area: AreaLocateItem) => {
      const drawn = areasRef.current.some((a) => a.code === area.code);
      if (drawn || area.code === selectedRef.current) return clearHover();
      if (hoverShownRef.current?.code === area.code) return;
      clearHover();
      hoverShownRef.current = area;
      hoverPolyRef.current = area.kakao_polygons.map((rings) =>
        new kakao.maps.Polygon({
          map,
          path: rings.map((ring) => ring.map((p) => new kakao.maps.LatLng(p.lat, p.lng))),
          clickable: false,
          ...HOVER_STYLE,
        }),
      );
      // 상권 이름: 상권 중심에 작은 글자표 (textContent 로 넣어 HTML 로 해석되지 않게 한다)
      const tag = document.createElement("div");
      tag.className = "pointer-events-none whitespace-nowrap rounded-md bg-white/95 px-2 py-1 text-[14px] font-bold text-ink-800 shadow ring-1 ring-line";
      tag.textContent = area.name;
      hoverLabelRef.current = new kakao.maps.CustomOverlay({
        map,
        position: new kakao.maps.LatLng(area.center_lat, area.center_lng),
        content: tag,
        yAnchor: 0.5,
        zIndex: 5,
      });
    };

    // 움직이는 동안에도 일정 간격마다 조회한다 (멈출 때까지 기다리지 않는다). 응답은 커서가 아직 그 상권 안에 있을 때만 보여 준다.
    let latest: { lat: number; lng: number } | null = null;

    const request = async (lat: number, lng: number) => {
      try {
        const res = await locateAreas(lat, lng);
        const hit = res.matched === "inside" ? res.items[0] : undefined;
        if (!hit) {
          const shown = hoverShownRef.current;
          if (latest && (!shown || !inArea(shown, latest.lat, latest.lng))) clearHover();
          return;
        }
        hoverCacheRef.current.set(hit.code, hit);
        if (latest && inArea(hit, latest.lat, latest.lng)) showOrClear(hit);
      } catch {
        // 조회 실패는 무시 (다음 움직임에서 다시 조회한다)
      }
    };

    const onMove = (e: any) => {
      const lat = e.latLng.getLat();
      const lng = e.latLng.getLng();
      latest = { lat, lng };
      const shown = hoverShownRef.current;
      if (shown && inArea(shown, lat, lng)) return;
      const cached = [...hoverCacheRef.current.values()].find((a) => inArea(a, lat, lng));
      if (cached) return showOrClear(cached);
      if (!timer) {
        timer = setTimeout(() => {
          timer = undefined;
          if (latest) request(latest.lat, latest.lng);
        }, HOVER_DELAY_MS);
      }
    };
    const onLeave = () => {
      latest = null;
      clearTimeout(timer);
      timer = undefined;
      clearHover();
    };

    kakao.maps.event.addListener(map, "mousemove", onMove);
    container?.addEventListener("mouseleave", onLeave);
    return () => {
      kakao.maps.event.removeListener(map, "mousemove", onMove);
      container?.removeEventListener("mouseleave", onLeave);
      clearTimeout(timer);
      clearHover();
    };
  }, [ready]);

  // 선택된 상권만 진하게
  useEffect(() => {
    drawnRef.current.forEach((d) => {
      const style = d.code === selectedCode ? POLYGON_STYLE : POLYGON_DIM_STYLE;
      d.polygons.forEach((p) => p.setOptions(style));
    });
  }, [selectedCode, areas, point, ready]);

  // 점포 마커: 업종이 바뀌어 stores 가 바뀌면 이전 마커를 지우고 새로 그린다. 폴리곤 위에 겹쳐 보인다.
  useEffect(() => {
    if (!ready) return;
    const kakao = window.kakao;
    const map = mapRef.current;

    const clear = () => {
      storeCardRef.current?.setMap(null);
      storeCardRef.current = null;
      clustererRef.current?.clear();
      clustererRef.current = null;
      storeMarkersRef.current.forEach((m) => m.setMap(null));
      storeMarkersRef.current = [];
    };
    clear();
    if (!stores) return clear;

    const closeCard = () => {
      storeCardRef.current?.setMap(null);
      storeCardRef.current = null;
    };
    const image = (key: keyof typeof STORE_ICONS, hover = false) => {
      const icon = STORE_ICONS[key];
      return new kakao.maps.MarkerImage(hover ? icon.hoverSrc : icon.src, new kakao.maps.Size(icon.size, icon.size), {
        offset: new kakao.maps.Point(icon.size / 2, icon.size / 2),
      });
    };
    const images = { same: image("same"), franchise: image("franchise"), mine: image("mine") };
    const hoverImages = { same: image("same", true), franchise: image("franchise", true), mine: image("mine", true) };

    const make = (store: StoreItem, key: keyof typeof STORE_ICONS) => {
      const position = new kakao.maps.LatLng(store.lat, store.lng);
      const marker = new kakao.maps.Marker({
        position,
        image: images[key],
        title: store.name,
        zIndex: key === "mine" ? 3 : key === "franchise" ? 2 : 1,
      });
      kakao.maps.event.addListener(marker, "mouseover", () => marker.setImage(hoverImages[key]));
      kakao.maps.event.addListener(marker, "mouseout", () => marker.setImage(images[key]));
      kakao.maps.event.addListener(marker, "click", () => {
        closeCard();
        storeCardRef.current = new kakao.maps.CustomOverlay({
          map,
          position,
          content: buildStoreCard(store, closeCard),
          yAnchor: 1.25,
          zIndex: 10,
        });
      });
      return marker;
    };

    // 내 브랜드 점포는 프랜차이즈 중에서도 더 크게 보이고, 묶음 안에 숨지 않도록 항상 따로 그린다
    const mine = stores.franchise.filter((s) => s.is_my_brand).map((s) => make(s, "mine"));
    const markers = [
      ...stores.same.map((s) => make(s, "same")),
      ...stores.franchise.filter((s) => !s.is_my_brand).map((s) => make(s, "franchise")),
    ];
    storeMarkersRef.current = [...markers, ...mine];
    mine.forEach((m) => m.setMap(map));

    if (markers.length + mine.length >= CLUSTER_FROM && kakao.maps.MarkerClusterer) {
      clustererRef.current = new kakao.maps.MarkerClusterer({
        map,
        averageCenter: true,
        minLevel: 4,
        minClusterSize: 3,
        // 묶음 표시 (카카오 클러스터러 설정값)
        styles: [
          {
            width: "40px",
            height: "40px",
            background: "rgba(31, 58, 95, 0.88)",
            borderRadius: "20px",
            color: "#fff",
            textAlign: "center",
            fontWeight: "bold",
            lineHeight: "40px",
          },
        ],
      });
      clustererRef.current.addMarkers(markers);
    } else {
      markers.forEach((m) => m.setMap(map));
    }

    // 지도의 빈 곳을 누르면 설명 카드를 닫는다
    kakao.maps.event.addListener(map, "click", closeCard);
    return () => {
      kakao.maps.event.removeListener(map, "click", closeCard);
      clear();
    };
  }, [ready, stores]);

  return <div ref={containerRef} className="absolute inset-0 z-[0]" />;
}
