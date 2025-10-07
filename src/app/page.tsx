import Card from "@/components/organisms/card";
import Button from "@/components/atoms/button";
import CopyButton from "@/components/molecules/copy-button";
import { getZones } from "src/http/azion/zones/get-zones";

async function Home() {
  return (
    <>
      <section className="max-w-screen-lg xl:max-w-screen-xl mx-auto">
        <div className="sm:flex sm:space-x-6 space-y-4 sm:space-y-0 items-center">
          <a href="https://github.com/jvidalv/vital">
            <Button>Visit on Github</Button>
          </a>
          <CopyButton text="npx degit jvidalv/nextal my-nextjs-app" />
        </div>
      </section>
    </>
  );
}

export default Home;
