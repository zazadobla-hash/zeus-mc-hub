import { Routes, Route } from "react-router-dom";
import AppShell from "@/components/AppShell";
import Home from "@/pages/Home";
import JavaMods from "@/pages/JavaMods";
import BedrockAddons from "@/pages/BedrockAddons";
import Library from "@/pages/Library";
import Guides from "@/pages/Guides";

// One <Route> per page in src/pages; BrowserRouter already wraps this in main.tsx.
export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<Home />} />
        <Route path="/mods-java" element={<JavaMods />} />
        <Route path="/addons-bedrock" element={<BedrockAddons />} />
        <Route path="/biblioteca" element={<Library />} />
        <Route path="/guias" element={<Guides />} />
        <Route path="*" element={<Home />} />
      </Route>
    </Routes>
  );
}
