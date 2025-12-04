import { Outlet } from "react-router-dom";
import HeaderBar from "../components/Layout/HeaderBar";

export default function AppLayout() {
  return (
    <>
      <HeaderBar />
      <main className="pt-3">
        <Outlet />
      </main>
    </>
  );
}
