import type {NextConfig} from "next";
const config:NextConfig={output:"standalone",poweredByHeader:false,experimental:{serverActions:{bodySizeLimit:"2mb"}},async headers(){return [{source:"/recruitment/:path*",headers:[{key:"Cache-Control",value:"private, no-store"},{key:"X-Content-Type-Options",value:"nosniff"},{key:"X-Frame-Options",value:"DENY"},{key:"Referrer-Policy",value:"no-referrer"}]}]}};
export default config;
