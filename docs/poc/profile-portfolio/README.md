# 個人檔案作品集 POC

從 repo 根目錄執行 `python -m http.server 3032 --directory docs/poc/profile-portfolio`，開啟 `http://localhost:3032/`。使用寬版及窄版檢視作品集，活動卡片可開啟同目錄的詳情頁。可用下列情境檢視本人與未登入訪客的差異。

| 網址 | 可檢視的情境 |
| --- | --- |
| `/?view=owner` | 有內容的燈塔夥伴。可編輯已儲存的服務、開啟訪客預覽及複製連結。 |
| `/?view=owner&lighthouse=empty` | 新燈塔夥伴。本人可新增第一項服務，訪客預覽會省略空區及導覽項目。 |
| `/?view=owner&lighthouse=off` | 未具燈塔權限。省略徽章、服務、近期與過往活動及相關導覽。 |
| `/?view=owner&failServiceSave=1` | 模擬儲存服務失敗，保留編輯內容。 |
| `/?publicEmail=on` | 訪客可複製示範聯絡信箱。 |
| `/?publicEmail=empty` | 公開開關已開啟，聯絡信箱為空時省略信封圖示。 |

預設不公開信箱。本人可用信封前往同語系的公開資料設定，訪客會看到停用圖示及「未公開電子郵件」。原型使用合成資料，服務編輯只保存在目前瀏覽器。正式產品的作品集與燈塔授權、公開場次、已加入人數及服務儲存需要串接後端。

## 公開資料設定

Web 產品的 `/settings/public-info` 提供選填的「聯絡信箱」。未修改時省略 multipart 的 `contactEmail`，清空時送空字串，自訂時送地址。公開開關以 `isEmailPublic` 另行送出。需要後端 `GET/PUT /api/v1/users/me` 在本人資料中回傳 `contactEmail`。已清空或無可驗證預設值時回傳 `null`，有值時回傳後端選定的地址。沒有此欄位的舊版 API 會顯示聯絡信箱設定暫時不可用。先前已開啟公開的使用者仍可關閉開關。

公開檔案的 `publicEmail` 必須由後端依 FR-04 篩選，包含獨立儲存的聯絡信箱、明確的公開同意、訪客存取權限及可驗證的原始 Google 註冊信箱預設值。

[個人檔案作品集 PRD](https://docs.google.com/document/d/1AjKB7gVyWzvO3nihPdrY8uTOyUVeh_yQd31T49ermBE) · [需求 #626](https://github.com/daodaoedu/daodao/issues/626)
