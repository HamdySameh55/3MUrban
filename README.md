# 3MUrban

<img width="1280" height="720" alt="3MUrban storefront screenshot" src="https://github.com/user-attachments/assets/79e4e3f2-5e37-4128-8bcc-c8ff6e1e24ec" />

3MUrban is a full-stack e-commerce application for a men's clothing brand in Egypt: a bilingual (English / Arabic) React storefront backed by an ASP.NET Core 9 Web API. Customers can browse the catalog by category, filter and search products, add items to a cart or wishlist, check out with a shipping method, and track their orders. Staff get an admin back office for products, categories, orders, store settings, shipping methods and homepage content. Authentication is JWT-based, with the token carried in an HTTP-only cookie and a double-submit CSRF token on every mutating request, and authorization is enforced per resource so a customer can only read or change their own cart, wishlist and orders.

Live: 

## Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite 6, React Router 6, Tailwind CSS 3, i18next / react-i18next, lucide-react |
| Backend | ASP.NET Core 9 (net9.0) Web API, EF Core 9 with SQL Server, JWT bearer authentication |
| Architecture | N-layer split: API / Application / Core / Infrastructure, with EF Core migrations and an xUnit test project |
| Tooling | Dockerfile for the API, `appsettings.template.json` for configuration |

## Repository layout

```
src/                             React storefront (pages, components, contexts, services, i18n)
ThreeMUrban.Server/
  ThreeMUrban.API/               API host: controllers, middleware, authorization handlers
  ThreeMUrban.Application/       DTOs and service interfaces
  ThreeMUrban.Core/              Entities and enums
  ThreeMUrban.Infrastructure/    EF Core DbContext, migrations, service implementations
  ThreeMUrban.Tests/             xUnit tests (auth, cart, catalog, orders, admin)
  DatabaseDesign/                ERD, schema and design decision records
  ProjectAudit/                  Architecture and deployment audit notes
  ThreeMUrban.sln
```

## Run it locally

Prerequisites: Node 18 or newer, the .NET 9 SDK, a SQL Server instance (LocalDB, Express, or a container), and the EF Core CLI (`dotnet tool install --global dotnet-ef`).

### Frontend

```bash
npm install
npm run dev          # http://localhost:5173
```

The frontend reads its API origin from `VITE_API_URL`. Leave it unset when the API is served from the same origin; otherwise set it in a `.env` file:

```bash
VITE_API_URL=https://localhost:7001
```

### Backend

```bash
cd ThreeMUrban.Server

# 1. Create your local settings file and fill in the placeholders
cp ThreeMUrban.API/appsettings.template.json ThreeMUrban.API/appsettings.json
#    ConnectionStrings:DefaultConnection  -> your SQL Server connection string
#    Jwt:Key                              -> at least 32 random characters
#    Cors:AllowedOrigins                  -> your frontend origin (http://localhost:5173 by default)
#    AdminBootstrap                       -> the first admin account to create

# 2. Apply the EF Core migrations
dotnet ef database update --project ThreeMUrban.Infrastructure --startup-project ThreeMUrban.API

# 3. Run the API
dotnet run --project ThreeMUrban.API
```

`appsettings.json` is git-ignored; only the template is committed, so no secrets live in this repository.

Build and test everything:

```bash
cd ThreeMUrban.Server
dotnet build ThreeMUrban.sln
dotnet test
```

## Notes

- Product images can be stored locally or on Cloudinary; both implementations sit behind `IImageStorageService`, and the Cloudinary credentials are optional in the template.
- The storefront ships English and Arabic resources and switches language from the header.
