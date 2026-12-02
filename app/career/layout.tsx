import {PublicCareerNav,PublicCareerFooter} from "../public-career-shell";
export default function CareerLayout({children}:{children:React.ReactNode}){return <div className="landing minimal-careers glass-careers career-glass"><PublicCareerNav live career/>{children}<PublicCareerFooter live/></div>}
