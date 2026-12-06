# Backend deployment notes

## Local development

From the project root:

```powershell
py -m venv .venv
.venv\Scripts\activate
py -m pip install -r backend/requirements.txt
py -m uvicorn backend.main:app --reload --port 8000
```

API documentation: http://127.0.0.1:8000/docs

## Important database note

The included SQLite database is intended for local development and demonstrations.
Many serverless platforms, including typical Vercel function deployments, use
ephemeral or read-only filesystems. A SQLite file stored inside a serverless
function is not a reliable persistent production database.

For a deployed application with persistent records, use a hosted database such
as PostgreSQL and configure its connection string as an environment variable.
Do not put database credentials in frontend code or commit them to GitHub.

## Deploying separately

A straightforward deployment approach is:
1. Deploy the FastAPI backend to a Python-compatible hosting service.
2. Configure `ALLOWED_ORIGINS` to include your frontend URL.
3. Set `VITE_API_BASE_URL` in the frontend hosting environment to the backend URL.
4. Deploy the Vite frontend to Vercel.

`api/index.py` is included as a Vercel Python-function entry point for experimentation.
It does not remove the SQLite persistence limitation described above.
