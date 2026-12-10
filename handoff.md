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
| **Milestone 2** | **Comic Details Screen** (`Solo Horizon — Comic Details`) + Chapter List | **Done** | Hero metadata, rating/readers, genres, expandable synopsis, Bookmark/Share (có fallback clipboard trên Web), lọc ngôn ngữ (`All`, `VI`, `EN`, ...), Sort Newest/Oldest, Load more chapters, External chapter fallback |
| **Milestone 3** | **Comic Reader Screen** (`Solo Horizon — Comic Reader`, Light & Dark) | **Done** | Tải trang từ MangaDex `/at-home/server/{chapterId}`, proxy `/api/page` cho Web, 4 nền solid (`#FFFFFF`, `#F8FAFC`, `#121620`, `#0B0E14`), bộ đếm trang theo scroll (hỗ trợ cả webtoon/manhwa trang dài), thanh scrubber, chọn chất lượng Data Saver/HD, chuyển chương trước/sau & modal chọn chương nhanh theo đúng ngôn ngữ đang đọc (hỗ trợ tới 500 chương, sắp xếp số chương `1 → N` / `N → 1`) |
| **Milestone 4** | **Explore & Search Screen** + **Trending Now** | **Done** | Tìm kiếm live (debounce 400ms, hỗ trợ tiếng Việt có dấu & không dấu, `order[relevance]=desc`), Modal chọn thể loại, lọc trạng thái, sắp xếp, Load more, và trang riêng `src/app/trending.tsx` |
| **Milestone 5** | **Library & History Screens** | **Done** | Library tập trung vào truyện đã bookmark (tìm kiếm inline, sắp xếp, gỡ bookmark), History theo dõi tiến độ đọc & xóa từng mục, đồng bộ 2 chiều với Supabase |
| **Milestone 6** | **Supabase Backend + Auth + Profile & Settings** | **Done** | PostgreSQL schema (`supabase/schema.sql`) + RLS + `GRANT`, `@supabase/supabase-js` + `AsyncStorage` sync, màn hình Đăng nhập/Đăng ký (`src/app/auth.tsx`) cập nhật session/profile ngay lập tức, màn hình **Profile & Settings** (`src/app/(tabs)/profile.tsx`) hiển thị lỗi sync nếu có, chỉnh sửa hồ sơ, sở thích, cài đặt Reader & đồng bộ tài khoản |

---

## 3. Cấu trúc file chính đã triển khai
- **Theme & Types:**
  - `src/constants/theme.ts` — Tokens màu Light/Dark, `FontFamilies`, `Spacing`, `Radius`.
  - `src/types/manga.ts` — `MangaItem`, `ContinueReadingItem`, `HomeFeedData`, `ChapterItem`, `ChapterFeedResponse`.
- **Services, Backend & State:**
  - `supabase/schema.sql` & `.env.example` — Schema PostgreSQL (`profiles`, `bookmarks`, `reading_history`), trigger tự tạo profile khi đăng ký, và Row-Level Security (RLS).
  - `src/lib/supabase.ts` — Supabase client SSR-safe dùng `AsyncStorage` (tương thích Expo Go, Web & SideStore `.ipa`).
  - `src/context/auth-context.tsx` — `AuthProvider` & `useAuth` (đăng ký, đăng nhập, đăng xuất, chỉnh sửa profile).
  - `src/context/library-context.tsx` — `LibraryProvider` & `useLibrary` (lưu local `AsyncStorage` + đồng bộ cloud Supabase cho `bookmarks` & `reading_history`).
  - `src/services/mangadex.ts` — `fetchHomeFeed`, `fetchMangaById`, `fetchMangaStatistics`, `fetchMangaChapters`, `fetchChapterPages`.
- **Web Proxy Routes (tránh lỗi 403 Bot Challenge của MangaDex trên trình duyệt):**
  - `src/app/api/mangadex/[...path]+api.ts` — Proxy `/api/mangadex/*` -> `https://api.mangadex.org/*`.
  - `src/app/api/cover/[...path]+api.ts` — Proxy `/api/cover/*` -> `https://uploads.mangadex.org/covers/*`.
  - `src/app/api/page+api.ts` — Proxy `/api/page?url=...` -> `https://*.mangadex.network/*` cho ảnh trang truyện trong Reader (chặn redirect SSRF, kiểm tra `image/*`, `nosniff`, timeout 15s).
- **Security Audit (cloudflare/security-audit-skill):**
  - Đã kiểm tra toàn bộ repo: `.env` chưa từng commit vào git history; siết chặt Web API proxy routes (endpoint allowlist, chống path traversal & SSRF redirect), thêm `with check` cho Supabase RLS `UPDATE` policies + giới hạn bucket `avatars` (`5 MB`, `jpg/png/webp`), kiểm tra protocol `http/https` trước khi mở `externalUrl`, và thêm `permissions: contents: read` cho GitHub Actions.
- **Navigation & Screens:**
  - `src/app/_layout.tsx` — Load `PlusJakartaSans`, bọc `ThemeProvider` + `LibraryProvider`, cấu hình `Stack`.
  - `src/app/(tabs)/_layout.tsx` & `src/components/navigation/floating-tab-bar.tsx` — Thanh tab nổi 5 mục (`Home`, `Explore`, `Library`, `History`, `Profile`).
  - `src/app/(tabs)/index.tsx` & `src/components/home/*` — Màn hình Home (Hero Banner Carousel chọn ngẫu nhiên 5 bộ từ top 36 phổ biến, có hiệu ứng parallax/scale/auto-play trên UI thread với Reanimated, Continue Reading dùng dữ liệu đọc thật từ `LibraryContext`, Trending Now -> `/trending`).
  - `src/app/(tabs)/explore.tsx` & `src/components/explore/*` — Màn hình Explore & Search.
  - `src/app/(tabs)/library.tsx`, `src/app/(tabs)/history.tsx` & `src/components/library/*` — Màn hình Library & History.
  - `src/app/trending.tsx` — Trang bảng xếp hạng Trending Now riêng.
  - `src/app/(tabs)/profile.tsx` & `src/app/auth.tsx` — Màn hình Profile, Settings, Đăng nhập/Đăng ký & Upload Avatar (`expo-image-picker` + Supabase Storage).
  - `src/app/comic/[id].tsx` & `src/components/comic/*` — Màn hình Comic Details.
  - `src/app/reader/[chapterId].tsx` & `src/components/reader/*` — Màn hình Comic Reader (cuộn dọc Webtoon & lật từng trang Page-by-Page, scrubber, chuyển chương, modal chọn chương).

---

## 4. Lưu ý kỹ thuật quan trọng
1. **MangaDex API trên Web vs Mobile:**
   - Trình duyệt gửi `Origin`/`Referer` bị MangaDex trả `403 Bot challenge not passed`. Vì `app.json` đang bật `"web": { "output": "server" }`, trên Web mọi request tự động đi qua `/api/mangadex` và `/api/cover`. Trên iOS/Android gọi trực tiếp kèm `User-Agent: MangaApp/1.0`.
2. **External Chapters trên MangaDex:**
   - Một số bộ (ví dụ *Solo Leveling*) có chương `externalUrl` trỏ sang Webnovel/MangaPlus (`pages: 0`). App tự động mở qua `expo-web-browser` khi bấm vào các chương này.
3. **SSR Hydration trên Web:**
   - `src/hooks/use-color-scheme.web.ts` dùng `useSyncExternalStore` để đồng bộ Light/Dark giữa SSR và Client, tránh cảnh báo hydration mismatch.
4. **Profile Preferences, Theme & Reader Page-by-Page (Mới cập nhật):**
   - `App Theme` (`light` / `dark` / `system`) trong `ProfileScreen` đã nối qua `useResolvedColorScheme()` và `RootLayout` (`ThemeProvider` + `StatusBar`), đổi màu toàn app ngay lập tức.
   - `Favorite Genres` tự động tổng hợp từ lịch sử đọc + truyện đã bookmark (`topReadGenres` trong `LibraryContext`) và đồng bộ lên `profiles.favorite_genres`.
   - `Reading Preferences` (`readerMode`: `webtoon` | `manga`, `autoHideToolbar`) đã nối 2 chiều giữa `ProfileScreen` và `ComicReaderScreen`, bổ sung chế độ lật từng trang ngang (`Page-by-Page`), và đã gỡ bỏ `Reader Background` thừa.
   - **Đồng bộ tên truyện & mô tả theo ngôn ngữ (`ComicDetailScreen`):** Khi chọn ngôn ngữ lọc chương (`VI`, `EN`, ...), tên truyện và mô tả tự động hiển thị theo bản dịch tương ứng trên MangaDex (nếu MangaDex chưa có mô tả cho ngôn ngữ đó sẽ fallback bản mặc định kèm chú thích rõ).
   - **Milestone 5 (Hoàn thành — Library & History):**
     - Tạo component tái sử dụng `src/components/library/library-comic-card.tsx` khớp thiết kế `MangaApp — iOS Library` của Google Stitch.
     - Hoàn thiện `src/app/(tabs)/library.tsx` (tập trung vào truyện đã lưu/Bookmarks, tìm kiếm inline, sắp xếp Mới lưu / A–Z, nút `Resume`/`View`, gỡ bookmark, pull-to-refresh).
     - Hoàn thiện `src/app/(tabs)/history.tsx` (lịch sử đọc theo thời gian gần nhất, tìm kiếm inline, nút `Resume` vào thẳng chương đang đọc, xóa từng mục lịch sử đồng bộ cả local & Supabase).
   - **Milestone 4 (Hoàn thành — Explore & Search):**
     - Bổ sung `fetchGenreTags` (`GET /manga/tag`) và `searchManga` (`GET /manga` hỗ trợ từ khóa, thể loại, trạng thái `ongoing`/`completed`, sắp xếp `popular`/`latest`/`rating`, phân trang) vào `src/services/mangadex.ts`.
     - Tạo `src/components/explore/explore-comic-card.tsx` khớp thiết kế 2-column grid trong Stitch `MangaApp — iOS Explore & Search`.
     - Hoàn thiện `src/app/(tabs)/explore.tsx` với thanh tìm kiếm debounce 400ms, nút mở Modal chọn thể loại (ưu tiên `topReadGenres` lên đầu), bộ lọc trạng thái, sắp xếp và nút `Load More`.
     - Bỏ ô nhập `Avatar URL`, tích hợp `expo-image-picker` + Supabase Storage (`avatars` bucket) để người dùng chọn và cắt ảnh đại diện trực tiếp từ thư viện máy.
     - Sửa lỗi **iOS `NSURL` double-encoding** bằng helper `buildQuery()` trong `src/services/mangadex.ts` (mã hóa chuẩn `%5B`/`%5D` giúp tìm kiếm tiếng Việt trên iOS hoạt động chính xác).
     - Sửa lỗi bàn phím iOS không tự ẩn khi tìm kiếm (`blurOnSubmit`, `Keyboard.dismiss()`, `keyboardDismissMode="on-drag"`).
   - Dọn dẹp `ProfileScreen`: bỏ nút `Đồng bộ dữ liệu` (thay bằng pull-to-refresh) và bỏ nút `Reading History` trùng với tab History.

---

## 5. Đóng gói file `.ipa` miễn phí cho SideStore (GitHub Actions)
- **Workflow:** `.github/workflows/build-ios-ipa.yml` (`Build iOS IPA (SideStore)`), chạy trên `macos-latest` miễn phí của GitHub Actions, trigger bằng **Run workflow** (`workflow_dispatch`) hoặc tag `v*`.
- **Cấu hình iOS & Icon trong `app.json`:**
  - `name`: `MangaApp`, `ios.bundleIdentifier`: `com.mangaapp.reader`, `ios.buildNumber`: `1`, `ios.supportsTablet`: `true`, `ios.infoPlist.ITSAppUsesNonExemptEncryption`: `false`.
  - Đã thay icon chính thức cho MangaApp (`assets/images/icon.png` 1024×1024, `assets/images/splash-icon.png` nền `#080E1A`, `assets/images/favicon.png` 64×64) và trỏ `ios.icon` sang `./assets/images/icon.png`.
  - Plugin `expo-image-picker` đã khai báo `photosPermission` để chọn avatar trên bản native iOS.
  - Không dùng entitlement trả phí (Push Notifications, Sign in with Apple, iCloud, App Groups) để tương thích hoàn toàn với Apple ID miễn phí của SideStore.
- **GitHub Secrets cần thêm (Settings -> Secrets and variables -> Actions):**
  - `EXPO_PUBLIC_SUPABASE_URL`
  - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- **Kết quả:** Tải artifact `MangaApp-iOS-SideStore-IPA` (`MangaApp.ipa` unsigned) và cài trực tiếp qua SideStore trên iPhone.

---

## 6. Tối ưu Desktop & Responsive Web (không ảnh hưởng iOS/Android)
- **Responsive Hook (`src/hooks/use-web-layout.ts`) & Global CSS (`src/global.css`):** Tự động nhận diện viewport Web (`isWideWeb >= 768px`, `isDesktop >= 1024px`) và chia số cột động (Explore/Trending 2–5 cột, Library/History 1–3 cột) mà vẫn giữ nguyên 100% layout native iOS/Android. Dùng `useSyncExternalStore` để đồng bộ SSR (`"web": { "output": "server" }`) và Client, không còn lỗi React Hydration Mismatch.
- **Desktop Sticky Top Nav (`src/components/navigation/web-top-nav.tsx`):** Thay thế floating bottom tab bar trên màn hình Web rộng (`>= 768px`), tích hợp chuyển tab, đổi nhanh Light/Dark theme, nút Sign In và Avatar.
- **Home, Explore, Trending, Library, History, Auth:**
  - Căn giữa theo `maxWidth: 1280px` (`460px` cho Auth).
  - **Hero Banner Carousel (`src/components/home/hero-banner-carousel.tsx`):** Trên Web dùng track `Animated.View` + `withTiming` (`translateX`) để trượt slide mượt mà, có nút mũi tên Prev/Next, tạm dừng khi hover và tự động chuyển slide mỗi 3.5s.
  - **Trending Now & Recently Updated:** Hiển thị gọn **1 hàng 5 item** trên desktop (`>= 1024px`).
- **Bắt buộc đăng nhập cho Bookmark, Library, History & Continue Reading (đồng nhất Web + iOS/Android):**
  - `src/context/library-context.tsx` tách cache theo từng user (`mangaapp:library_v2:<userId>`), xóa sạch dữ liệu và cache cũ khi đăng xuất/guest, và chặn `toggleBookmark` / `markChapterRead` / `removeHistoryEntry` khi chưa đăng nhập.
  - `normalizeCoverUrl` trong `src/services/mangadex.ts` tự chuẩn hóa URL ảnh bìa giữa iOS (`https://uploads.mangadex.org/covers/...`) và Web (`/api/cover/...`) để tránh lỗi đen ảnh khi đồng bộ qua Supabase.
  - Trang Home ẩn **Continue Reading** khi chưa đăng nhập; **Library** & **History** hiển thị thẻ yêu cầu đăng nhập; bấm **Bookmark** ở Comic Details khi chưa đăng nhập sẽ chuyển tới `/auth`.
- **Comic Details & Profile:** Comic Details dùng Hero Card 2 cột + danh sách chương 2 cột trên desktop; Profile dùng bố cục 2 cột (Card hồ sơ bên trái, Favorite Genres / Reading Preferences / Appearance / Account bên phải), giữ nguyên toàn bộ các góp ý trước đó (không thêm lại Reader Background, giữ tách biệt Library & History, đồng bộ ngôn ngữ).
- **Comic Reader:** Thanh toolbar căn giữa gọn gàng (`maxWidth: 896px` / `680px`), popover cài đặt (`src/components/reader/reader-settings-popover.tsx`) căn thẳng hàng với toolbar, khung đọc Webtoon mở rộng tới `820px` trên desktop, và hỗ trợ phím tắt bàn phím (`←`/`→` lật trang, `[`/`]` chuyển chương, `M` đổi chế độ đọc, `Space` ẩn/hiện thanh công cụ, `Esc` thoát).
- **Deploy Web lên Vercel:** Đã thêm `api/index.js` (`expo-server/adapter/vercel`) và `vercel.json` (`buildCommand: npx expo export --platform web`, `outputDirectory: dist/client`). Chỉ cần import repo vào Vercel và thêm `EXPO_PUBLIC_SUPABASE_URL` + `EXPO_PUBLIC_SUPABASE_ANON_KEY`.

---

## 7. Lệnh chạy & kiểm tra
```bash
npx expo start        # Chạy dev server (Expo Go / Web localhost:8081)
npx expo lint         # Kiểm tra ESLint (0 errors)
npx tsc --noEmit      # Kiểm tra TypeScript
```
