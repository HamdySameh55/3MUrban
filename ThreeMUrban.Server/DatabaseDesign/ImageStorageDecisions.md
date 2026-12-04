# 3MUrban — Image Storage Decisions

*Documentation only. No implementation performed. Approved architecture.*

---

## 1. Approved Architecture Summary

### Storage Strategy
- **Development & Initial Release**: Local Server File Storage.
- **Future**: Cloud storage (Amazon S3, Azure Blob Storage, or other compatible providers) can be swapped in without changing product business logic or frontend workflows.
- **Database**: SQL Server stores image metadata and references (ImageUrl, StorageKey) only — NOT binary image data.
- **Abstraction**: Application code must depend on an `IImageStorageService` interface, not directly on local filesystem implementation.

### Why Local Storage First
- Simpler development and debugging.
- No external cloud dependencies during initial development.
- Faster image upload/download (no network latency to cloud provider).
- Lower cost during development and initial release.
- Easier to test and validate before committing to a cloud provider.

### Why Abstraction is Required
- Prevents vendor lock-in.
- Allows seamless migration to cloud storage later.
- Keeps product/color/image business logic decoupled from storage implementation.
- Enables testing with in-memory or mock storage providers.

---

## 2. Image Upload Workflow

### Step-by-Step Flow

```
[Admin React UI]
       │
       ▼
1. Admin selects one or more image files
   (via file input / drag-and-drop)
       │
       ▼
2. React displays image previews
   (using FileReader / URL.createObjectURL)
       │
       ▼
3. React sends files to ASP.NET Core API
   (multipart/form-data POST request)
       │
       ▼
4. API validates file type, size, and content
   (extension check + magic number validation)
       │
       ▼
5. Backend generates unique, safe filename
   (GUID + validated extension, no original filename)
       │
       ▼
6. Backend stores file in dedicated storage directory
   (outside source-code folders; path from configuration)
       │
       ▼
7. Backend stores metadata in SQL Server
   (ProductImages table: ProductId, ColorId, ImageUrl, StorageKey, IsPrimary, DisplayOrder, IsActive, CreatedAt)
       │
       ▼
8. API returns image URLs to React
   (JSON response with image IDs and URLs)
       │
       ▼
9. React displays images using returned URLs
   (static file serving or API endpoint)
```

### Detailed Step Descriptions

| Step | Actor | Action | Details |
|------|-------|--------|---------|
| 1 | Admin (React) | Select images | File input accepts JPEG, PNG, WebP only. Multiple files allowed. |
| 2 | React | Display previews | Use `URL.createObjectURL(file)` for immediate preview. Show file name and size. |
| 3 | React | Send to API | `POST /api/products/{id}/images` with `multipart/form-data`. Include `isPrimary` flag and `displayOrder` if known. |
| 4 | API | Validate | Check file extension, MIME type, file size, and actual file content (magic numbers). Reject executables and unsupported types. |
| 5 | Backend | Generate filename | Use `Guid.NewGuid().ToString()` + validated extension. Never use original filename. |
| 6 | Backend | Store file | Save to configured storage directory (see Section 4). Ensure directory exists. |
| 7 | Backend | Store metadata | Insert into `ProductImages` table with `ImageUrl` (public path) and `StorageKey` (internal path). |
| 8 | API | Return URLs | JSON response: `{ images: [{ id, url, isPrimary, displayOrder }] }`. |
| 9 | React | Display | Use returned URLs in `<img src={url} alt={altText} />`. |

---

## 3. File Validation and Security

### File Type Validation

| Check | Method | Details |
|-------|--------|---------|
| **Extension check** | Whitelist | Only `.jpg`, `.jpeg`, `.png`, `.webp` allowed. |
| **MIME type check** | Content-Type header | Validate against `image/jpeg`, `image/png`, `image/webp`. |
| **Magic number check** | File content inspection | Read first 4-12 bytes of file and compare against known signatures: |
| | | JPEG: `FF D8 FF` |
| | | PNG: `89 50 4E 47 0D 0A 1A 0A` |
| | | WebP: `52 49 46 46 ?? ?? ?? ?? 57 45 42 50` (RIFF...WEBP) |
| **Executable rejection** | Content inspection | Reject any file containing executable signatures (e.g., `MZ` for PE, `#!/bin`, `<?php`, `<script>`). |

### File Size Limits

| Limit | Value | Configurable? |
|-------|-------|---------------|
| **Max file size per image** | 5 MB (recommended default) | ✅ Yes — via configuration |
| **Max total upload size** | 25 MB (recommended default) | ✅ Yes — via configuration |
| **Max images per product** | 20 (recommended default) | ✅ Yes — via configuration |

### Security Rules

1. **Never trust the original filename**: The original filename is user-controlled and may contain path traversal sequences (`../`), null bytes, or malicious characters.
2. **Generate unique filenames**: Use `Guid.NewGuid()` or similar to create a safe, unique filename.
3. **Prevent path traversal**: Validate that the resolved storage path stays within the configured storage directory. Use `Path.GetFullPath()` and verify it starts with the configured base path.
4. **Validate actual file content**: Do not rely solely on file extensions or Content-Type headers (both are client-controlled). Always inspect magic numbers.
5. **Reject executables**: Any file with executable signatures must be rejected regardless of extension.
6. **Sanitize file paths**: Never concatenate user input into file paths. Use parameterized paths or well-defined naming conventions.
7. **Restrict storage directory**: The storage directory must be outside the application's source-code and deployment folders (or in a dedicated `wwwroot/uploads` folder if using ASP.NET Core static files).

---

## 4. Storage Directory Strategy

### Directory Structure

```
{StorageRoot}/
├── products/
│   ├── {productId}/
│   │   ├── images/
│   │   │   ├── {guid}.jpg
│   │   │   ├── {guid}.png
│   │   │   └── {guid}.webp
│   │   └── colors/
│   │       ├── {colorId}/
│   │       │   ├── {guid}.jpg
│   │       │   └── {guid}.png
│   │       └── ...
│   └── ...
└── ...
```

### Directory Rules

1. **Storage root comes from configuration**: The base path (e.g., `C:\Storage\3MUrban\` or `/var/storage/3murban/`) is read from `appsettings.json` / environment variables, not hardcoded.
2. **Organize by product ID**: Each product gets its own subdirectory to keep files organized and simplify cleanup.
3. **Color-specific images**: Stored under `products/{productId}/colors/{colorId}/` for clear association.
4. **General product images**: Stored under `products/{productId}/images/`.
5. **Outside source-code folders**: The storage directory must NOT be inside `src/`, `ThreeMUrban.Server/`, or any project directory. It should be a dedicated path (e.g., `/var/data/3murban/uploads/` or `C:\Data\3MUrban\uploads\`).
6. **No source-code contamination**: Never save uploaded files to `wwwroot` unless intentionally serving static files; even then, use a dedicated uploads subfolder.

### Configuration Keys (Names Only)

| Configuration Key | Purpose | Example Value (DO NOT USE IN PRODUCTION) |
|---|---|---|
| `ImageStorage:StorageRoot` | Base directory for all uploaded images | `C:\Data\3MUrban\uploads\` (dev) |
| `ImageStorage:MaxFileSizeBytes` | Maximum file size per image in bytes | `5242880` (5 MB) |
| `ImageStorage:MaxTotalSizeBytes` | Maximum total upload size per request | `26214400` (25 MB) |
| `ImageStorage:MaxImagesPerProduct` | Maximum number of images per product | `20` |
| `ImageStorage:AllowedExtensions` | Comma-separated allowed extensions | `.jpg,.jpeg,.png,.webp` |
| `ImageStorage:BaseUrl` | Public URL prefix for serving images | `https://cdn.3murban.com/images/` or `/images/` |

---

## 5. Database Integration

### Existing Database Design (Respect — Do Not Redesign)

The existing `ProductImages` table (from `DatabaseSchema.md`, section 7) already supports the required fields:

| Column | Type | Purpose | Status |
|--------|------|---------|--------|
| `id` | int PK | Primary key | ✅ Existing |
| `productId` | int FK → Products | Links image to a product | ✅ Existing |
| `colorId` | int FK → ProductColors (NULLable) | Links image to a specific color (NULL = general product image) | ✅ Existing |
| `imageUrl` | varchar(255) NOT NULL | Public URL for frontend display | ✅ Existing |
| `isPrimary` | bit NOT NULL DEFAULT 0 | Whether this is the primary image | ✅ Existing |
| `displayOrder` | int NOT NULL DEFAULT 0 | Ordering of images in the gallery | ✅ Existing |
| `isActive` | bit NOT NULL DEFAULT 1 | Soft delete flag | ✅ Existing |
| `createdAt` | datetime2 | Upload timestamp | ✅ Existing |

### Recommended Addition: `StorageKey` Column

The existing schema stores `imageUrl` (public URL). To support the abstraction layer and future cloud migration, a `StorageKey` column should be added to track the internal storage path:

| Column | Type | Purpose | Status |
|--------|------|---------|--------|
| `storageKey` | varchar(500) NOT NULL | Internal storage key/path (e.g., `products/123/images/abc123.jpg`). Used by `IImageStorageService` to locate, delete, or retrieve the file. | ✅ **APPROVED (S1)** — required column |

**Rationale**: The `imageUrl` may change if the storage provider changes (e.g., from `/images/abc.jpg` to `https://s3.amazonaws.com/...`). The `storageKey` provides a stable internal reference that works across storage providers.

**If NOT added**: The application can derive the storage key from `imageUrl` (e.g., extract the path), but this is fragile and provider-specific.

### Optional Addition: Bilingual Alt Text

| Column | Type | Purpose | Status |
|--------|------|---------|--------|
| `altTextEn` | varchar(255) NULL | English alt text for accessibility | ⚠️ **Optional addition** — frontend currently uses generic alt text. |
| `altTextAr` | varchar(255) NULL | Arabic alt text for accessibility | ⚠️ **Optional addition** — deferred unless accessibility requirements demand it. |

### Database Rules

1. **General product images**: `colorId = NULL` — applies to all colors.
2. **Color-specific images**: `colorId = {colorId}` — applies only to that color variant.
3. **Primary image**: `isPrimary = 1` — enforced by unique constraint `(productId, isPrimary) WHERE isPrimary = 1`.
4. **Image ordering**: `displayOrder` controls the sequence in the frontend gallery.
5. **Soft delete**: `isActive = 0` — image is hidden from frontend but file may remain (or be cleaned up by a background job).
6. **One primary per product**: The unique constraint prevents multiple primary images for the same product.

### Image Deletion Rules

1. **Soft delete first**: Set `isActive = 0` on the `ProductImages` record. This hides the image from the frontend immediately.
2. **Physical file deletion**: A background job or admin action can physically delete the file from storage using the `storageKey`.
3. **Reference check**: Before deleting a file, verify no other `ProductImages` record references the same `storageKey` (to avoid deleting a file still in use).
4. **Color cascade**: If a `ProductColor` is deleted, its associated `ProductImages` records should be soft-deleted (or hard-deleted with file cleanup).
5. **Product cascade**: If a `Product` is deleted, all associated `ProductImages` records are cascade-deleted (FK ON DELETE CASCADE). Physical file cleanup must be handled separately.

---

## 6. IImageStorageService Abstraction

### Purpose
Define a contract (interface) that all storage implementations must fulfill. The application depends on this abstraction, not on any concrete storage provider.

### Required Operations (Conceptual — NOT C# Code)

| Operation | Purpose | Parameters | Return |
|-----------|---------|------------|--------|
| `UploadAsync` | Store a file and return its storage key | `Stream fileStream, string fileName, string contentType, string productId, string? colorId` | `Task<string>` (storage key) |
| `GetUrlAsync` | Get the public URL for a stored file | `string storageKey` | `Task<string>` (public URL) |
| `DeleteAsync` | Delete a file from storage | `string storageKey` | `Task<bool>` (success) |
| `ExistsAsync` | Check if a file exists | `string storageKey` | `Task<bool>` |
| `GetStreamAsync` | Get a read stream for a file (for serving) | `string storageKey` | `Task<Stream>` |

### Implementation Strategy

```
IImageStorageService (abstraction)
       │
       ├── LocalImageStorageService (initial implementation)
       │     └── Stores files on local filesystem
       │     └── Returns local URLs (e.g., /images/products/123/abc.jpg)
       │
       ├── S3ImageStorageService (future)
       │     └── Stores files in Amazon S3
       │     └── Returns S3 URLs (e.g., https://s3.amazonaws.com/bucket/key)
       │
       └── AzureBlobStorageService (future)
             └── Stores files in Azure Blob Storage
             └── Returns Blob URLs (e.g., https://account.blob.core.windows.net/container/key)
```

### Phase 1 Implementation Status
- `app.UseStaticFiles()` is registered in `ThreeMUrban.API/Program.cs`.
- `ThreeMUrban.API/wwwroot/images/` exists (with `.gitkeep`) as the local image root.
- No upload endpoint, no `IImageStorageService` implementation, and no image validation logic are included in Phase 1. The abstraction remains the required design for Phase 4.

### Switching Providers
To switch from local storage to cloud storage:
1. Implement the new provider's `IImageStorageService` (e.g., `S3ImageStorageService`).
2. Update the DI registration (swap `LocalImageStorageService` for `S3ImageStorageService`).
3. **No changes** to product business logic, controllers, or frontend.
4. Existing `storageKey` values may need migration (e.g., upload local files to S3 and update `storageKey` values).

---

## 7. Future Cloud Migration Strategy

### When to Migrate
- When the hosting provider does not support persistent file storage.
- When scaling requires CDN distribution.
- When storage volume exceeds local disk capacity.
- When multi-region deployment is needed.

### Migration Steps (Conceptual)

1. **Implement cloud storage service**: Create `S3ImageStorageService` or `AzureBlobStorageService` implementing `IImageStorageService`.
2. **Register in DI**: Swap the registration from `LocalImageStorageService` to the cloud implementation.
3. **Migrate existing files**: Write a migration script that:
   - Reads all `storageKey` values from `ProductImages` table.
   - Uploads each file from local storage to cloud storage.
   - Updates `storageKey` values to cloud paths.
   - Updates `imageUrl` values to cloud URLs.
4. **Verify**: Test all image URLs resolve correctly.
5. **Clean up**: Remove local files after confirming cloud migration.
6. **Update configuration**: Set `ImageStorage:BaseUrl` to cloud CDN URL.

### Key Principle
The `storageKey` is the internal reference. If the migration script updates `storageKey` and `imageUrl` consistently, the application code remains unchanged.

---

## 8. Deployment Requirements

### Hosting Provider Requirements

| Requirement | Details |
|-------------|---------|
| **Persistent file storage** | The hosting provider must support persistent file storage that survives application restarts and deployments. |
| **Backup planning** | Uploaded image files must be included in the provider's backup strategy (or a separate backup process). |
| **Image URL accessibility** | Image URLs returned by the API must be accessible from the frontend (publicly or via authenticated endpoints). |
| **Storage path from configuration** | Production storage paths must come from configuration (environment variables / secrets manager), never hardcoded. |
| **No persistent storage → Cloud required** | If the hosting provider does not support persistent storage (e.g., ephemeral containers, serverless), cloud storage (S3/Azure) is required before production deployment. |

### Configuration for Production

| Setting | Development | Production |
|---------|------------|------------|
| `ImageStorage:StorageRoot` | Local path (e.g., `C:\Data\3MUrban\uploads\`) | Cloud storage bucket/container name, or persistent volume mount |
| `ImageStorage:BaseUrl` | `/images/` (local static files) | Cloud CDN URL (e.g., `https://cdn.3murban.com/images/`) |
| `ImageStorage:MaxFileSizeBytes` | 5 MB | 5 MB (or as configured) |
| `ImageStorage:MaxTotalSizeBytes` | 25 MB | 25 MB (or as configured) |

### Backup Strategy
1. **Database backups**: Include `ProductImages` table metadata (already part of DB backup).
2. **File backups**: Include the storage directory (`StorageRoot`) in backup planning.
3. **Consistency**: Database and file backups should be taken at the same point in time (or use a snapshot) to avoid orphaned files or missing references.
4. **Recovery**: On restore, both DB and files must be restored together.

---

## 9. Remaining Configuration Decisions

These items are **not all in Phase 1 scope**. The storage-key and static-serving decisions are resolved; the rest are implementation-level or deferred:

| # | Decision | Options | Status |
|---|----------|---------|--------|
| 1 | Whether to add `StorageKey` column to `ProductImages` table | Add column vs. derive from `imageUrl` | ✅ APPROVED (S1) — added as `varchar(500) NOT NULL` |
| 2 | Whether to add bilingual alt text columns (`altTextEn`, `altTextAr`) | Add vs. defer | Deferred unless accessibility demands |
| 3 | Maximum file size limit (default 5 MB) | 5 MB, 10 MB, or custom | Implementation-level (Phase 4) |
| 4 | Maximum images per product (default 20) | 10, 20, 50 | Implementation-level (Phase 4) |
| 5 | Storage directory path for development | `C:\Data\3MUrban\uploads\` or similar | Implementation-level (Phase 4); `wwwroot/images` is the Phase 1 static root |
| 6 | Image serving method | Static files middleware vs. API endpoint | ✅ APPROVED (D4) — static files middleware |
| 7 | Whether to implement `IImageStorageService` abstraction now or later | Now (interface only) vs. later (when cloud needed) | Abstraction retained; implementation deferred to Phase 4 |
| 8 | Image optimization/resizing | Resize on upload, generate thumbnails, or serve original | Deferred — not in initial scope |
| 9 | Image deletion strategy | Immediate physical delete vs. soft delete + background cleanup | Recommended: soft delete + background cleanup (Phase 4) |

---

## 10. What This Document Does NOT Cover

The following are **deferred** to future implementation phases:

- Actual C# code for `IImageStorageService` or `LocalImageStorageService` (Phase 4).
- ASP.NET Core static file middleware configuration — Phase 1 registers `app.UseStaticFiles()` and serves `wwwroot/images`; upload endpoints remain Phase 4.
- Image upload controller endpoints (Phase 4).
- ❌ Image optimization/resizing (Phase 4+).
- ❌ CDN configuration (Phase 11 — deployment).
- ❌ Image migration scripts for cloud migration (Phase 11+).

---

## References

- `ERD.md` — `PRODUCTIMAGES` table definition (lines 85-94).
- `DatabaseSchema.md` — Section 7 (ProductImages SQL table).
- `DesignDecisions.md` — Section 3 (Order Snapshots — references imageSnapshot).
- `SecondPassAudit.md` — Section 3 (Product Images) and Unresolved Business Decisions.
- `FrontendBackendMapping.md` — Image upload endpoints (proposed).