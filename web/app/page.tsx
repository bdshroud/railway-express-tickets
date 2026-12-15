import { Hero } from "@/components/site/hero"
import { Navbar } from "@/components/site/navbar"

export default function Page() {
  return (
    <>
      <a
        href="#search"
        className="sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:bg-blue focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:not-sr-only"
      >
        Skip to train search
      </a>
      <Navbar />
      <main id="main-content">
        <Hero />
      </main>
    </>
  )
}
