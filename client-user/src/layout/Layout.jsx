import { Outlet } from 'react-router-dom';
import ButtonUp from '../Ui/ButtonUp';
import Header from './Header';
import Splash from './splash';

export default function MainContent() {
  return (
    <div className="relative flex-1 flex flex-col bg-[#FFFDF7] text-[#24333C]">
      <Splash />
      <Header />
      <main className="flex-1 w-full">
        <Outlet />
        <ButtonUp />
      </main>
    </div>
  );
}
