# Privacy
Updated: 30 December 2026

Make It Mine asks Hevy for the permissions shown on Hevy's consent screen: read workouts; read, create and edit routines and routine folders; read exercises and pinned notes. In practice it reads your workouts to suggest your loads, reads exercises to match names, and creates new routines to save your import. It never edits or deletes your saved workouts or routines, and never reads body measurements or your profile.

There is no database. Your Hevy tokens stay in an encrypted cookie in your browser and are deleted when you disconnect. Screenshot reading is in the current build and happens on your phone: the image is never uploaded; only the OCR library and its Spanish/English language data download, once, and are cached on the device. No user data is used to train models, and no language model runs inside the product.

Shared links encode the edited routine itself — title, exercises, sets, reps and structure — never your account, your history or your loads. Older links encoded the pasted routine text, which could include anything typed into it; new links carry only the reviewed exercises. Whoever opens a link connects their own Hevy account and receives loads suggested from their own history.
