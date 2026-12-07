import AboutHero from "./_components/hero/AboutHero";
import AboutTarget from "./_components/target/AboutTarget";
import AboutAnalysis from "./_components/AboutAnalysis";
import AboutAnalysisInput from "./_components/input/AboutAnalysisInput";
import AboutSituation from "./_components/situation/AboutSituation";
import AboutReport from "./_components/AboutReport";
import AboutSupport from "./_components/support/AboutSupport";
import AboutCTA from "./_components/AboutCTA";
import ScrollTopButton from "./_components/shared/ScrollTopButton";

export default function AboutPage() {
    return (
        // 헤더는 fixed라 위 여백을 두지 않고, 첫 화면이 헤더 뒤까지 채운다
        <div className="overflow-x-clip">
            <div>
                <AboutHero />
                <AboutTarget />
                <AboutAnalysis />
                <AboutAnalysisInput />
                <AboutSituation />
                <AboutReport />
                <AboutSupport />
                <AboutCTA />
            </div>
            <ScrollTopButton />
        </div>
    );
}