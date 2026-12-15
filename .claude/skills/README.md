# סקילים חיצוניים שהותקנו בריפו

Claude Code טוען אוטומטית כל סקיל בתיקייה הזו בכל סשן שעובד על הריפו.
הקבצים הועתקו כמו שהם, בגרסה נעולה. לעדכון: להעתיק מחדש מהריפו המקורי ולעדכן כאן את ה-commit.

| סקיל | מקור | commit | רישיון | מה עושה |
|---|---|---|---|---|
| `unslop` | [heydamir/unslop](https://github.com/heydamir/unslop) | `896748a` (11.12.2026) | CC-BY-4.0 (חובה לשמור קרדיט ל-Damir Sokolovsky) | מזהה ומתקן עיצוב שנראה "כאילו AI עשה אותו" בדפי HTML/CSS. כולל כללים ייעודיים לעברית ול-RTL ב-`references/rtl.md`. |
| `ponytail`, `ponytail-review`, `ponytail-audit`, `ponytail-debt`, `ponytail-task-to-pr` | [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | `c018488` (14.12.2026) | MIT | גורם לסוכן לכתוב את השינוי הקטן והפשוט ביותר שעובד: בלי קוד מיותר, בלי תלויות חדשות. |

לא הותקנו בכוונה:
- ה-hooks של ponytail (לוח משימות שכותב ל-`~/.config/ponytail` ו-webhook אופציונלי), ו-`ponytail-help` ו-`ponytail-gain` שמתעדים אותם.
- `agents/openai.yaml` של unslop (רלוונטי ל-Codex בלבד).

התיקייה `.claude/` מוחרגת מהפריסה ב-`.vercelignore`, ו-GitHub Pages מעתיק רק קבצים מרשימה מותרת, כך שהיא לא עולה לאוויר.
