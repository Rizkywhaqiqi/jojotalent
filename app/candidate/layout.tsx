import {requireCandidate} from "../../lib/candidate-auth";
import CandidateNav from "./candidate-nav";
export const dynamic="force-dynamic";
export default async function Layout({children}:{children:React.ReactNode}){await requireCandidate();return <div className="shell demo-shell professional-shell"><CandidateNav/><main className="portal-content">{children}</main></div>}
