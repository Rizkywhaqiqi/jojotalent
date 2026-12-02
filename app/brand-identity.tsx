import Image from "next/image";
export const brands=[{name:"Jojo Juice",src:"/images/brands/jojo.png"},{name:"JLY Dessert",src:"/images/brands/jly.png"},{name:"Guulak",src:"/images/brands/guulak.png"},{name:"Anna Saltbread",src:"/images/brands/anna.png"}] as const;
export function JojoMark(){return <Image className="jojo-official-mark" src="/images/brands/jojo.png" alt="" width={52} height={52} sizes="52px"/>}
export function BrandLogos(){return <>{brands.map(brand=><div className="official-brand" key={brand.name}><Image src={brand.src} alt={brand.name} width={144} height={72} sizes="(max-width: 760px) 104px, 144px"/></div>)}</>}
