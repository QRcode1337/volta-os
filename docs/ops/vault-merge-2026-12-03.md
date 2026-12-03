# Vault merge — 2026-12-03

**Keeper:** `~/Pieces-Vault`. **Copies:** `/Volumes/Voltamachina/voltamachine_v3/voltamachine_v3` (v3), `/Volumes/Voltamachina/god`.

## Done
- **Step 1:** v3 and god unregistered in Obsidian (backup: `~/Library/Application Support/obsidian/obsidian.json.bak-2026-12-03`). Obsidian CLI and Volta OS `/api/vaults` now list Pieces-Vault, Quantum, Voltamachine (and Sandbox in Obsidian).
- **Step 2:** 437 files copied from v3 into Pieces-Vault, none overwritten (`rsync --ignore-existing`): Showmeufos and AARO-2026 JSON/text, Documents/AI text, CSVs, HTML and `P-ADIC_LENGTH_SCALE_HYPOTHESIS.md`. god had nothing that Pieces-Vault lacked.
- **Differing notes:** 130 files exist in both but differ; the Pieces-Vault copy is newer in every case, so nothing was taken from the copies.

## Held (not copied) — 2072 files, 12.0 GB
The boot disk has 17 GB free, so the PDFs, video and archives were not copied. Graphify caches are regenerable; the OmniRoute 24h request log is a 76 MB log dump. Full list: `vault-merge-2026-12-03-held.csv`.

| Group | Files | Size |
|---|---|---|
| 04-UAP/Showmeufos | 79 | 3,173 MB |
| 04-UAP/AARO-2026 | 36 | 2,230 MB |
| Documents/Science | 405 | 1,349 MB |
| Documents/VOLTA GRIMIORE | 225 | 1,257 MB |
| Media/Downloads-2026-11-10 | 98 | 1,108 MB |
| 05-Projects/Projects and Tools | 32 | 445 MB |
| SourceFiles/Changeling_ A Book of Qualities -- Wachter, Aidan -- 2021.pdf | 1 | 123 MB |
| Documents/AI | 15 | 122 MB |
| 04-UAP/nsa-umbra-graph | 1 | 100 MB |
| graphify caches | 737 | 78 MB |
| SourceFiles/AureaSapientia.pdf | 1 | 69 MB |
| 05-Projects/Aliens and Angels | 13 | 64 MB |
| SourceFiles/1788416647709_Agentic_Design_Patterns__A_Hands_On_Guide_to_Building_Intelligent_Systems_Preview_30ad91bd.pdf | 1 | 60 MB |
| SourceFiles/Advanced_Lattice_Quantum_Chromodynamics_Course_.pdf | 1 | 41 MB |
| SourceFiles/RedBook Millenial Edition.pdf | 1 | 41 MB |
| 05-Projects/The Rulers | 2 | 41 MB |
| SourceFiles/1788420153781_Meta_Cognition__Advanced_Theories__Mechanisms__and_Applications_Preview_0925502d.pdf | 1 | 41 MB |
| SourceFiles/TimeMattersLatest.pdf | 1 | 32 MB |
| SourceFiles/Electrochemically reconfigurable architected materials.pdf | 1 | 30 MB |
| SourceFiles/New Scientist Magazine - July 18 2026.pdf | 1 | 29 MB |
| SourceFiles/ADAPTIVE METHOD AND APPARATUS FOR FORECASTING AND CONTROLLING NEUROLOGICAL DISTURBANCES UNDERA MULTI-LEVEL CONTROL.pdf | 1 | 27 MB |
| SourceFiles/Quantum_Brain_Dynamics_and_Quantum_AI_Course_76cc5a7e (1).pdf | 1 | 26 MB |
| SourceFiles/Quantum_Brain_Dynamics_and_Quantum_AI_Course_76cc5a7e.pdf | 1 | 26 MB |
| SourceFiles/SWARMBRAIN-EMBODIED AGENT FOR REAL-TIME STRATEGY GAME STARCRAFT II VIA LARGE LANGUAGE MODELS.pdf | 1 | 25 MB |
| SourceFiles/Fundamentals In Quantum Algorithms - A Tutorial Series Using Qiskit Continued.pdf | 1 | 25 MB |

## Step 3 (needs your OK)
Choose where the held binaries live, then delete the two copies:
- **A.** Move them into one `Pieces-Vault-attachments` folder on Voltamachina (or Windsor) and delete the copies — frees ~3 GB net on Voltamachina beyond the deduped notes (v3 13 GB + god 1.6 GB, minus 12 GB kept).
- **B.** Drop them: most are source PDFs that may already live elsewhere (check before deleting).

## PDF check (2026-12-03)
815 held PDFs (10.0 GB) compared by SHA-256 against ~19,800 PDFs on the Mac (Spotlight), Voltamachina and Windsor (copies excluded). Per-file list: `vault-merge-2026-12-03-pdfs.csv`.

| Result | Files | Size |
|---|---|---|
| Exact copy elsewhere (mostly `~/Documents/Science` and `~/Documents/Q`) | 754 | 7.17 GB |
| Same name in Google Drive `VOLTA GRIMIORE` (sizes differ; likely online-only placeholders) | 24 | 0.42 GB |
| OCR-derived caches (`AARO-2026/_state/ocr_cache`, `nsa-umbra.ocr.pdf`), regenerable from the originals | 33 | 2.33 GB |
| Unique originals, now copied into Pieces-Vault | 4 | 0.11 GB |

Unique originals copied: Showmeufos Release-7 D180 (McCoy personnel record), D157 (Italy 1952), D156 (Guam 1956), and `Documents/AI/SourceFiles/Machine Learning for Systems and Systems for Machine Learning.pdf`.

## Google Drive PDFs
All 24 same-name PDFs are in your own My Drive `VOLTA GRIMIORE` folder with identical byte sizes and are not trashed. They are online-only here, so no content hash was taken (Drive's metadata gives none).

## Non-PDF held files (520, 1.9 GB) — list: `vault-merge-2026-12-03-other.csv`
- Exact copy elsewhere: 106 files, 0.58 GB (mostly `Voltamachina/thestrangesttimes`, `Science`, `q`).
- **No copy anywhere: 414 files, 1.29 GB.** Largest groups: `Media/Downloads-2026-11-10` (~600 MB: stems zip, WAVs, Grok imagine zips), `05-Projects/Projects and Tools` grokbot/hypit reference MP4s (~314 MB), `rulers_qc.tgz` (41 MB), PDF-figure extracts (psychonaut manual, ritual-of-opening, Shiva's Dance; regenerable from the PDFs). These must be moved somewhere before the copies are deleted.

## PDFs linked into Pieces-Vault (no disk cost)
- 777 PDFs are now symlinks at their original vault paths, pointing to the identical copy in `~/Documents`, iCloud/Readdle, Google Drive, Voltamachina or Windsor. Obsidian resolves them after a vault reload.
- 139 `Telegram Archive Media` files linked from notes are symlinked to `/Volumes/Windsor/Quantum_VAULT_Telegram/media-by-topic` (1 not found there).
- 128 AARO-2026 notes had an "Open original" link that climbed out of the vault (`../../…`); each now uses the `file:///Volumes/Voltamachina/UAP-UFO-2026-RELEASES/…` path. Originals backed up to `~/Documents/PROJECTS/ErisMornCloud/vault-merge-2026-12-03/note-backups/`.
- Unresolved PDF links: 633 → 1 (`report.pdf` in an agent template). All unresolved links: 2,739 → 1,019.
- Not linked: 33 OCR-cache PDFs (only exist in the copies; derived) — they disappear with the copies unless moved.
- Symlinks to Voltamachina/Windsor open only while those drives are mounted.

## Step 3: copies archived and trashed (2026-12-03)

- Every file in the copies was checked. Each is in one of three states:
  - in Pieces-Vault, either identical or newer there (130 differ, and Pieces-Vault is newer in all of them);
  - linked into Pieces-Vault;
  - moved to the archive.
- **Archive:** `/Volumes/Voltamachina/Pieces-Vault-Archive/`
  - `files/` holds 1,314 copy-only files (4.7 GB), kept at their vault paths. These are the files that exist nowhere else, plus the files with copies elsewhere, plus the 24 Drive-matched PDFs.
  - `obsidian-config/v3` and `obsidian-config/god` hold each copy's `.obsidian` folder (876 MB), including the plugins Pieces-Vault lacks: copilot, smart-second-brain, text-extractor, vector-search and pieces-for-developers.
  - `MANIFEST.csv` gives each file's vault path, original path, archive path, size and any identical copy elsewhere.
- **Links:** 4 archived files that notes link to are symlinked back into Pieces-Vault. There are 0 broken symlinks.
- **Unresolved links left (66):**
  - links from AARO image notes to `UAP-UFO-2026-RELEASES` images by relative path;
  - transcript links into ErisMornCloud.
- **Trash:** `voltamachine_v3/voltamachine_v3` and `god` are in the Voltamachina Trash. They are recoverable until the Trash is emptied, which frees about 10 GB.
- **Kept:** the outer `voltamachine_v3/` folder, which holds the setup docs, `scripts/`, `LLM-Wiki/` and `Research_Inbox/`.
- **Not copied:** the `.smart-env` embeddings and the `.opencode/node_modules` from the copies. Both can be rebuilt.
- **Trash emptied 2026-12-03:** the two copies (9.5 GB) are permanently deleted. Voltamachina free space went from 10 GB to 91 GB.
- **Telegram media linked from Windsor (2026-12-03):**
  - 4,020 files in `Pieces-Vault/Telegram Archive Media` matched their Windsor copies byte for byte (SHA-256). They are now symlinks to `/Volumes/Windsor/Quantum_VAULT_Telegram/media-by-topic/`, so the folder is 92 KB instead of 650 MB.
  - 3 jpgs differ from Windsor and stay as local files.
  - The local copies went to the Mac's Trash as `Telegram Archive Media (local copies 2026-12-03)`.
  - Telegram media only opens while Windsor is mounted.
