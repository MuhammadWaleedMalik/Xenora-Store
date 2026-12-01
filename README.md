# Xenora Store

A Next.js storefront for Xenora women’s footwear. Shop product galleries and videos, choose a live size and color, check out with cash on delivery, track orders, request a size exchange, and redeem purchase credit.

## Run independently

```sh
pnpm install --frozen-lockfile
API_INTERNAL_URL=http://localhost:4000 DEMO_DATA=true pnpm dev
```

The Docker image takes the backend URL at runtime. To use the network created by the standalone Xenora backend Compose project, run the following from this checkout.

```sh
docker build --build-arg DEMO_DATA=true -t xenora-store .
docker run --rm --network xenora-backend_default -p 127.0.0.1:3000:3000 \
  -e API_INTERNAL_URL=http://gateway:4000 -e DEMO_DATA=true xenora-store
```

The backend repository documents startup and the assembled four-repository stack. [Xenora Backend](https://github.com/MuhammadWaleedMalik/xenora-backend)

The local catalog and campaign assets are illustrative. Replace them with approved campaign and product media before a public shop launch. Product images and video URLs are maintained from Xenora Admin.
