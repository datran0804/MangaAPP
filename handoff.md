# MangaApp — Project Handoff & Progress

## 1. Tổng quan dự án
- **Tên dự án:** MangaApp — Modern Comic Reading Platform
- **Google Stitch Project ID:** `projects/8892009871343311131`
- **Design System:** `MangaApp — Cyan Light` & `MangaApp — Cyan Dark` (Font: `Plus Jakarta Sans`, Primary: `#22B8CF` / `#006876`)
- **Tech Stack:** Expo SDK 58 (`~58.1.2`), React Native `0.88.2`, React `19.3.0`, TypeScript `~6.0.3`, Expo Router `~58.0.35`, `expo-image`, `@expo/vector-icons`, `@expo-google-fonts/plus-jakarta-sans`.
- **Nguồn dữ liệu:** MangaDex API v5 (`https://api.mangadex.org`, ảnh bìa `https://uploads.mangadex.org/covers`).
- **Ưu tiên:** Mobile-first (iOS/Android), hỗ trợ cả Light & Dark mode, có Expo Web preview.

---

## 2. Lộ trình 6 Milestone

| Milestone | Màn hình / Tính năng | Trạng thái | Ghi chú |
| :--- | :--- | :--- | :--- |
| **Milestone 1** | Design System, 5-tab Navigation, **Home Screen** (Light/Dark + MangaDex API) | **Done** | Spotlight, Continue Reading, Trending Now, Recently Updated, Skeleton, Pull-to-refresh |
| **Milestone 2** | **Comic Details Screen** (`Solo Horizon — Comic Details`) + Chapter List | **Done** | Hero metadata, rating/readers, genres, expandable synopsis, Bookmark/Share, Sort Newest/Oldest, Load more chapters, External chapter fallback |
| **Milestone 3** | **Comic Reader Screen** (`Solo Horizon — Comic Reader`, Light & Dark) | **Pending** | Tải trang từ MangaDex `/at-home/server/{chapterId}`, nền solid (`#FFFFFF`, `#F8FAFC`, `#121620`, `#0B0E14`), chuyển chương trước/sau |
| **Milestone 4** | **Explore & Search Screen** | **Pending** | Tìm kiếm live trên MangaDex `/manga?title=...`, lọc thể loại, bảng xếp hạng |
| **Milestone 5** | **Library & History Screens** | **Pending** | Kết nối `LibraryContext` (truyện đã bookmark & lịch sử đọc) |
| **Milestone 6** | **Profile & Settings Screen** | **Pending** | Chuyển Light/Dark mode, tùy chỉnh Reader, thống kê |

---

## 3. Cấu trúc file chính đã triển khai
- **Theme & Types:**
  - `src/constants/theme.ts` — Tokens màu Light/Dark, `FontFamilies`, `Spacing`, `Radius`.
  - `src/types/manga.ts` — `MangaItem`, `ContinueReadingItem`, `HomeFeedData`, `ChapterItem`, `ChapterFeedResponse`.
- **Services & State:**
  - `src/services/mangadex.ts` — `fetchHomeFeed`, `fetchMangaById`, `fetchMangaStatistics`, `fetchMangaChapters`.
  - `src/context/library-context.tsx` — `LibraryProvider` & `useLibrary` (bookmark & reading progress).
- **Web Proxy Routes (tránh lỗi 403 Bot Challenge của MangaDex trên trình duyệt):**
  - `src/app/api/mangadex/[...path]+api.ts` — Proxy `/api/mangadex/*` -> `https://api.mangadex.org/*`.
  - `src/app/api/cover/[...path]+api.ts` — Proxy `/api/cover/*` -> `https://uploads.mangadex.org/covers/*`.
- **Navigation & Screens:**
  - `src/app/_layout.tsx` — Load `PlusJakartaSans`, bọc `ThemeProvider` + `LibraryProvider`, cấu hình `Stack`.
  - `src/app/(tabs)/_layout.tsx` & `src/components/navigation/floating-tab-bar.tsx` — Thanh tab nổi 5 mục (`Home`, `Explore`, `Library`, `History`, `Profile`).
  - `src/app/(tabs)/index.tsx` & `src/components/home/*` — Màn hình Home.
  - `src/app/comic/[id].tsx` & `src/components/comic/*` — Màn hình Comic Details.
  - `src/app/reader/[chapterId].tsx` — Route placeholder cho Milestone 3.

---

## 4. Lưu ý kỹ thuật quan trọng
1. **MangaDex API trên Web vs Mobile:**
   - Trình duyệt gửi `Origin`/`Referer` bị MangaDex trả `403 Bot challenge not passed`. Vì `app.json` đang bật `"web": { "output": "server" }`, trên Web mọi request tự động đi qua `/api/mangadex` và `/api/cover`. Trên iOS/Android gọi trực tiếp kèm `User-Agent: MangaApp/1.0`.
2. **External Chapters trên MangaDex:**
   - Một số bộ (ví dụ *Solo Leveling*) có chương `externalUrl` trỏ sang Webnovel/MangaPlus (`pages: 0`). App tự động mở qua `expo-web-browser` khi bấm vào các chương này.
3. **SSR Hydration trên Web:**
   - `src/hooks/use-color-scheme.web.ts` dùng `useSyncExternalStore` để đồng bộ Light/Dark giữa SSR và Client, tránh cảnh báo hydration mismatch.

---

## 5. Lệnh chạy & kiểm tra
```bash
npx expo start        # Chạy dev server (Expo Go / Web localhost:8081)
npx expo lint         # Kiểm tra ESLint (0 errors)
npx tsc --noEmit      # Kiểm tra TypeScript
```
