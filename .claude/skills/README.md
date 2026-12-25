# סקילים חיצוניים שהותקנו בריפו

Claude Code טוען אוטומטית כל סקיל בתיקייה הזו בכל סשן שעובד על הריפו.
הקבצים הועתקו כמו שהם, בגרסה נעולה. לעדכון: להעתיק מחדש מהריפו המקורי ולעדכן כאן את ה-commit.

| סקיל | מקור | commit | רישיון | מה עושה |
|---|---|---|---|---|
| `unslop` | [heydamir/unslop](https://github.com/heydamir/unslop) | `896748a` (11.12.2026) | CC-BY-4.0 (חובה לשמור קרדיט ל-Damir Sokolovsky) | מזהה ומתקן עיצוב שנראה "כאילו AI עשה אותו" בדפי HTML/CSS. כולל כללים ייעודיים לעברית ול-RTL ב-`references/rtl.md`. |
| `ponytail`, `ponytail-review`, `ponytail-audit`, `ponytail-debt`, `ponytail-task-to-pr` | [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | `c018488` (14.12.2026) | MIT | גורם לסוכן לכתוב את השינוי הקטן והפשוט ביותר שעובד: בלי קוד מיותר, בלי תלויות חדשות. |
| `egm` (פלאגין שלם, נטען אוטומטית מהתיקייה) | [google/elephant-goldfish-model](https://github.com/google/elephant-goldfish-model) | `9e9b717` (15.12.2026) | Apache-2.0 | Elephant-Goldfish: סוכן עם כל ההקשר כותב מפרט, וסוקרים "טריים" בלי ההקשר בודקים אותו לפני שמתחילים לבנות. פקודה: `/egm`. |
| `claude-automation-recommender` | [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official), הפלאגין `claude-code-setup` | `2495147` (15.12.2026) | Apache-2.0 | סורק את הריפו וממליץ על אוטומציות ל-Claude Code (hooks, סקילים, MCP, סוכני משנה). קריאה בלבד. הותקן כסקיל רגיל, כי שם הפלאגין שמור לאנתרופיק ולא נטען מתיקייה. |
| `reanimate` | [NiazMorshed2007/reanimate](https://github.com/NiazMorshed2007/reanimate) | `3f7a55a` (31.10.2026) | MIT | משחזר אנימציה מסרטון, מאתר או מהקלטת מסך: מפרק לפריימים, כותב מפרט תנועה, בונה בקוד ומשווה למקור פריים מול פריים. שינוי מקומי יחיד: `chromiumPath()` ב-`scripts/lib.ts` משתמש ב-Chromium המותקן, כי ההורדה שלו חסומה בענן. |

לא הותקנו בכוונה:
- ה-hooks של ponytail (לוח משימות שכותב ל-`~/.config/ponytail` ו-webhook אופציונלי), ו-`ponytail-help` ו-`ponytail-gain` שמתעדים אותם.
- `agents/openai.yaml` של unslop (רלוונטי ל-Codex בלבד).
- מ-reanimate: תיקיית `site/` (אתר ההדגמה, עם קוד ונכסים של חברות אחרות).
- מ-egm: `docs/` חוץ מ-`docs/claude.md`, ו-`marketplace.json`.

התיקייה `.claude/` מוחרגת מהפריסה ב-`.vercelignore`, ו-GitHub Pages מעתיק רק קבצים מרשימה מותרת, כך שהיא לא עולה לאוויר.
