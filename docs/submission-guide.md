# Submission Guide (Roman Urdu)

Yeh file batati hai ke sir ko **kya**, **kahan se** aur **kaise** submit karna hai, aur live demo kaise dena hai.

## 1. Assignment ne kya maanga hai

| # | Cheez | Repo mein kahan hai | Kaise submit karni hai |
|---|---|---|---|
| 1 | **SRS document** (BRD + FRD + Acceptance criteria) | `docs/SRS.md` | Jo format sir ne kaha ho (Word/PDF) usi mein convert karke upload karein. GitHub par bhi mojood hai |
| 2 | **GitHub repo ka link** | https://github.com/2522-4cs-028-collab/migration-assessment-platform | Link copy karke submission jagah par paste karein |
| 2a | `intent.md` | repo root | Repo ke andar hai, alag upload ki zaroorat nahi |
| 2b | `specs.md` | repo root | ″ |
| 2c | `design.md` | repo root | ″ |
| 2d | `tasks.md` | repo root | ″ |
| 2e | `test-results.md` | repo root | ″ |
| 2f | `release-checklist.md` | repo root | ″ |

**Live link (Vercel):** https://software-engineering-project-gamma.vercel.app

**Optional (extra marks / live demo):**
- **Live link**: `docs/deployment.md` ke steps se banayein (Cloudflare Tunnel ka `https://….trycloudflare.com` link, ya Render ka `https://….onrender.com`).
- Demo ke **login details sirf sir ko zabani ya private message mein** dein. Kabhi GitHub ya public jagah par na likhein.

"Kahan upload karna hai" (LMS, Google Classroom, email) woh sir ki instruction ke mutabiq hoga. Upar wali cheezen hi wahan deni hain.

## 2. Submit karne se pehle (checklist)

- [x] `tasks.md` aur `docs/decision-log.md` (D-013) mein team members ke naam
- [ ] Har member apna hissa check karke `tasks.md` mein **Reviewed ☑** kare
- [ ] `npm test` chala kar **56/56 pass** confirm karein
- [ ] README ka demo script ek dafa browser mein chala kar dekhein
- [ ] `release-checklist.md` ke aakhir mein Product Owner ka naam, **Approve ☑** aur date
- [ ] Yeh sab changes commit aur push karein
- [ ] SRS ko Word/PDF mein export karein (agar sir ne file maangi ho)

## 3. Live demo kaise dena hai (short)

1. Laptop par terminal 1: `npm start`
2. Terminal 2: `npm run tunnel` → jo `https://….trycloudflare.com` link aaye, wahi live link hai
3. Demo ke dauran dono terminals khule rakhein aur laptop sleep na ho
4. Demo ka script README mein hai: **Customer → Owner → Reviewer → Customer → Security test**
5. Demo ke baad dono terminals mein `Ctrl+C`

Poori tafseel: `docs/deployment.md`.

## 4. Sir agar poochein to kya batana hai

| Sawal | Jawab |
|---|---|
| AI-DLC kaise follow kiya? | AI ne sawal, drafts, code aur tests propose kiye; har faisla team ne approve kiya aur `docs/decision-log.md` mein date ke saath record hai. Code commits mein AI co-author likha hai |
| Requirements kahan se aayi? | Sirf assignment brief se: `docs/assignment-requirements.md` mein har requirement ko ID di (A-01…, B-01…), aur SRS ki traceability table har ID ko FRD aur acceptance criteria se jorti hai |
| Testing ka saboot? | `test-results.md`: 56 automated tests, sab pass, aur development mein mile bugs aur un ka retest |
| Scoring ke rules asli hain? | Nahi. Illustrative sample rules hain, app mein "not official" likha hai, aur har mulk ke official portal ka link hai. Owner inhein edit karke "verified" kar sakta hai (D-015) |
| Human approval kahan hai? | Report sirf assigned Reviewer release kar sakta hai, confirmation tick aur current version ke saath; har release audit log mein jati hai |
| AI agent kyun nahi? | Optional tha; deadline ki wajah se defer kiya (D-015), `release-checklist.md` mein known limitation |
