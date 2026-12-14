import { Outlet } from 'react-router-dom';
import ButtonUp from '../Ui/ButtonUp';
import Header from './Header';
import Splash from './splash';

export default function MainContent() {
  return (
    <div className="relative min-h-screen bg-white">
      <Splash />
      <Header />
      <div className="pt-[0px]">
        <Outlet />
        <ButtonUp />
      </div>
    </div>
  );
}
