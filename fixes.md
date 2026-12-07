# Fix list (verified against official IFRS text) — apply in /tmp/rev/articles/*.html
Sources fetched: /tmp/ifrs18.md, /tmp/ifrs16.md, /tmp/ias36.md (ifrs.org html-standards 2026).

## Art1 ifrs18-income-statement-categories
- F1 «وتلزم الفقرة 50 المنشأة بالإفصاح» -> «وتلزم الفقرة 51 المنشأة بالإفصاح». VERIFIED: 49 assessment, 50 classification via 55-58/65-66, 51 disclosure.
- Add 51 to the list of paragraphs verified in «المصدر ونطاق المراجعة».

## Art2 ifrs18-operating-profit-subtotals
- F2 interest-in-operating reasoning: cite 65(a)(i) (liabilities from transactions involving only raising finance, tied to customer financing) + 59(a); not «ليست تكلفة تمويل».
- F3 sentence «لا تعرض الربح قبل التمويل والضرائب لأن فوائدها كلها داخل التشغيل» WRONG: 73 exemption applies only to an entity applying the 65(a)(ii) policy (verified line 624 of ifrs18.md). Present subtotal 69(b) or rewrite.
- F4 «صافي الربح واحد في الحالتين» -> reclassification phrasing (same items, different category; net profit unchanged, middle subtotal changes).

## Art3 ifrs16-lease-term-options
- F5 example: reduction to 3 remaining years needs a contractual termination option or a change in the non-cancellable period (18/20/21); add it.
- F6 «وتقيس الفقرة 21 الالتزام على المدة المعدلة بسعر الخصم المطبق» -> 40(a) with 41 (revised rate = IBR at reassessment date). VERIFIED (ifrs16.md lines 422-428).
- F7 224,209.05 -> 224,209.04 (522,631.28 - 298,422.24).
- F8 ROU: 39 adjusts ROU; any excess over its carrying amount goes to P&L.
- F9 state assumption that IBR at reassessment date is still 10% (41).

## Art4 ifrs16-lease-modification
- F10 state the assumption on the revised discount rate at modification date (45(c)); IBR still 10%.
- F11 closing Egyptian paragraph: 46(a) gain/loss only for scope decrease; 46(b) other modifications adjust ROU. VERIFIED (ifrs16.md line 486).
- F12 show factors 6.144567 / 4.355261 or use ≈.

## Art5 ias36-value-in-use
- F13 «الفقرات 38 إلى 45» for assumptions -> 33-36 (33(a) assumptions, 33(b)/35 five years, 33(c)/36 growth). Keep 43-45 for exclusions — verify numbering first.
- F14 double-counting ban is 56 (verified), not 32; 32 = reflect uncertainty in either cash flows or discount rate.
- F15 separate 44(a) restructuring-not-committed from 44(b) improvements/enhancements (44(b) has no commitment condition). VERIFIED (ias36.md 460-475).
- F16 discount factor precision: 1.404928 / 1.57351936 / 1.7623416832.
- F17 (optional) state zero residual value assumption.

## Process
- Round 2 ChatGPT in a NEW chat (old chat context full: /c/6b15eb63-5d9c-83e8-844d-e24e3fb7c377).
- ChatGPT mechanics: bulk form-input value does NOT register (React); use --mode keystrokes with short messages (~700 chars ok; 1800-char chunks time out). Send the live URL + review instructions instead of pasting the article.
- Claude: claude.ai config-c (config-b blocked there).
- No publish until peer Instinct + Muse + Claude + ChatGPT all OK, then my final check (check-links, check-publication-status, renders).

## Applied (in /tmp/rev/articles, NOT published)
- Art1: 50->51 + added 51 to verified list.
- Art2: 65(a)(1)/(2) reasoning, 73 exception rewritten, 69(b) presentation, common-error line, net-profit wording.
- Art3: termination option added to example, 21->40(a)+41, IBR assumption 10%, 224,209.05->.04, para 39 + excess to P&L.
- Art4: factors 6.144567/4.355261, 45(c) rate assumption, Saber paragraph split 46(a) vs 46(b).
- Art5: 38-45 -> 33 (+35, 33(c), 36), double counting 32->56, 44(a)/44(b)/48 split, factor precision.
- HTML tag balance checked on all five.
## Open
- F17 optional zero residual assumption (art5).
- Round 2 with ChatGPT on the diffs (new chat), Claude via claude.ai config-c, peer final verdict.

## Round 2 (ChatGPT, diffs) — results
- Art1: no remaining substantive note.
- Art2: 1 note -> added that the entity does not apply the 65(a)(2) policy choice (applied).
- Art3: 1 note -> 41 phrasing now states the implicit rate is not readily determinable (applied).
- Art4: 1 note -> same 45(c) phrasing fix (applied).
- Art5: OK (only a note to keep 47 conditions in mind).
## Still open
- Peer Instinct final verdict on all five; Claude attempt (claude.ai config-c).
- Then: my final check (check-links, check-publication-status, 1280/390 renders), one commit, live verification.

## Round 3 (peer, applied)
- Art1: Saber line now excludes discontinued operations too.
- Art3: clarified that the 5-year non-cancellable period is unchanged; the renewal period drops out; reassessment per 20, revised term per 18/21.
- Art4: factor 4.3552607.
- Art5: (الفقرة 43) added for the two exclusions; zero residual value assumption stated; 56 citation defended with verbatim text.
## Next
- ChatGPT round 3 on these diffs; then updated file to Main for the peer's last member.
- Then Cloudflare Worker editor (approved, zero cost, email omarelbadry300@gmail.com, token scoped to this repo, password via vault).
- Then audit fixes.
