import React, { useEffect, useState } from "react";
import {
  LogOut,
  User,
  ChevronDown,
  Menu,
  Maximize,
  Minimize,
  Clock3,
  Shield,
  PanelLeft,
  PanelTop,
  Zap,
} from "lucide-react";
import Cookies from "js-cookie";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useDispatch, useSelector } from "react-redux";
import NotificationBadge from "./NotificationBadge";
import NotificationModal from "./NotificationModal";
import { logoutUser } from "../lib/authAPI";
import { getProfile } from "../redux/slices/profile/profileSlice";
import { fetchModules } from "../redux/slices/moduleSetting/moduleSlice";

const Navbar = ({
  navLayout = "left",
  onChangeNavLayout,
  onToggleMobileMenu,
}) => {
  const dispatch = useDispatch();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const { user } = useSelector((state) => state.profile);
  const { company } = useSelector((state) => state.company || {});

  useEffect(() => {
    dispatch(getProfile());
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchModules());
  }, [dispatch]);

  const userName = user?.name || Cookies.get("name") || "User";
  const userEmail = user?.email || Cookies.get("email") || "user@example.com";
  const userInitial = userName.charAt(0).toUpperCase();
  const role = Cookies.get("role") || "";

  const handleLogout = async () => {
    await logoutUser();
    Object.keys(Cookies.get()).forEach((cookieName) => {
      Cookies.remove(cookieName);
    });
    toast.success("Logged out successfully!");
  };

  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  };

  useEffect(() => {
    const handleChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleChange);
    return () => document.removeEventListener("fullscreenchange", handleChange);
  }, []);

  const roleStyles = {
    Owner: "bg-rose-50 text-rose-700 border-rose-200/80",
    Admin: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
    "Sr. Manager": "bg-purple-50 text-purple-700 border-purple-200/80",
    Manager: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    Member: "bg-slate-100 text-slate-700 border-slate-200/80",
  };

  const formatTime12Hour = (time) => {
    if (!time) return "";
    const [hours, minutes] = time.split(":");
    return new Date(0, 0, 0, hours, minutes).toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  const isWithinShift = (startTime, endTime) => {
    if (!startTime || !endTime) return false;
    const now = new Date();
    const [startH, startM] = startTime.split(":").map(Number);
    const [endH, endM] = endTime.split(":").map(Number);

    const start = new Date();
    start.setHours(startH, startM, 0, 0);

    const end = new Date();
    end.setHours(endH, endM, 0, 0);

    return now >= start && now <= end;
  };

  const shiftActive = user?.assignShift
    ? isWithinShift(user.assignShift.startTime, user.assignShift.endTime)
    : false;

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between shadow-sm shadow-slate-900/[0.04]">
      {/* Left Side — Mobile Trigger, Brand (Top mode), Role Badge & Live Shift Pill */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleMobileMenu}
          aria-label="Toggle Menu"
          className="lg:hidden p-2 rounded-xl border border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <Menu className="w-4 h-4" />
        </button>

        {/* Show Brand Mark in Navbar when Top Navigation Mode is Active */}
        {navLayout === "top" && (
          <Link
            to="/dashboard"
            className="flex items-center gap-2.5 pr-3 border-r border-slate-200/80 shrink-0"
          >
            <div
              className={`rounded-lg overflow-hidden flex items-center justify-center shrink-0 ${
                company?.logo
                  ? "w-8 h-8 bg-white border border-slate-200/60"
                  : "w-8 h-8 bg-gradient-to-br from-slate-900 via-indigo-900 to-blue-700 shadow-xs"
              }`}
            >
              {company?.logo ? (
                <img
                  src={
                    company.logo.startsWith("http")
                      ? company.logo
                      : `${import.meta.env.VITE_API_BASE_URL}${company.logo}`
                  }
                  alt={company.softwareName}
                  className="w-full h-full object-contain"
                />
              ) : (
                <Zap className="w-4 h-4 text-white" fill="white" />
              )}
            </div>
            <span className="font-bold text-slate-900 text-sm tracking-tight hidden sm:inline">
              {company?.softwareName || "Dothis2_2.0"}
            </span>
          </Link>
        )}

        {/* Role Pill */}
        {role && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-tight shrink-0 ${
              roleStyles[role] ||
              "bg-slate-100 text-slate-700 border-slate-200/80"
            }`}
          >
            <Shield className="w-3.5 h-3.5 opacity-80" />
            <span>{role}</span>
          </span>
        )}

        {/* Shift Indicator Pill (Null-Safe) */}
        {user?.assignShift?.name && (
          <div className="hidden md:inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-slate-50/90 px-3 py-1 text-xs">
            <span className="relative flex h-2 w-2 shrink-0">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  shiftActive ? "bg-emerald-400" : "bg-rose-400"
                }`}
              />
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  shiftActive ? "bg-emerald-500" : "bg-rose-500"
                }`}
              />
            </span>

            <span className="font-semibold text-slate-800">
              {user.assignShift.name}
            </span>

            <span className="h-3 w-px bg-slate-300/80" />

            <span className="inline-flex items-center gap-1 text-slate-500 font-medium tabular-nums">
              <Clock3 className="w-3 h-3 text-slate-400" />
              {formatTime12Hour(user.assignShift.startTime)} –{" "}
              {formatTime12Hour(user.assignShift.endTime)}
            </span>
          </div>
        )}
      </div>

      {/* Right Side — Layout Switcher, Utilities & Profile Dropdown */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Sidebar Position Switcher (Left vs Top) */}
        {onChangeNavLayout && (
          <div
            role="group"
            aria-label="Navigation Layout Switcher"
            className="hidden lg:inline-flex items-center rounded-lg border border-slate-200/90 bg-slate-100/80 p-0.5 shadow-2xs"
          >
            <button
              type="button"
              onClick={() => onChangeNavLayout("left")}
              title="Left Sidebar Layout"
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer ${
                navLayout === "left"
                  ? "bg-white text-indigo-700 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <PanelLeft className="w-3.5 h-3.5" />
              <span>Left</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeNavLayout("top")}
              title="Top Navigation Layout"
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer ${
                navLayout === "top"
                  ? "bg-white text-indigo-700 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <PanelTop className="w-3.5 h-3.5" />
              <span>Top</span>
            </button>
          </div>
        )}

        {/* Fullscreen Button */}
        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-500 hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-600 transition-all cursor-pointer"
        >
          {isFullscreen ? (
            <Minimize className="w-4 h-4" />
          ) : (
            <Maximize className="w-4 h-4" />
          )}
        </button>

        {/* Notifications */}
        <NotificationBadge onClick={() => setShowNotifications(true)} />

        <div className="hidden sm:block h-6 w-px bg-slate-200/80 mx-0.5" />

        {/* Profile Dropdown Trigger */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white pl-1.5 pr-2.5 py-1 hover:border-indigo-200 hover:bg-slate-50/80 transition-all cursor-pointer"
          >
            <div className="h-8 w-8 rounded-lg overflow-hidden flex items-center justify-center shrink-0 ring-1 ring-slate-200">
              {user?.profilePhoto ? (
                <img
                  src={
                    user.profilePhoto.startsWith("http")
                      ? user.profilePhoto
                      : `${import.meta.env.VITE_API_BASE_URL}${user.profilePhoto}`
                  }
                  alt={user?.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-slate-900 via-indigo-900 to-blue-700 flex items-center justify-center">
                  <span className="text-white text-xs font-bold">
                    {userInitial}
                  </span>
                </div>
              )}
            </div>

            <div className="hidden sm:flex flex-col items-start leading-tight max-w-[140px]">
              <span className="text-xs font-bold text-slate-800 truncate w-full text-left">
                {userName}
              </span>
              <span className="text-[10.5px] font-medium text-slate-400 truncate w-full text-left">
                {role || "Member"}
              </span>
            </div>

            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                isProfileOpen ? "rotate-180 text-indigo-600" : ""
              }`}
            />
          </button>

          {/* Profile Dropdown Menu */}
          {isProfileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white shadow-xl border border-slate-200/90 z-50 overflow-hidden">
              <div className="px-4 py-3 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white">
                <p className="text-xs font-bold truncate">{userName}</p>
                <p className="text-[11px] text-slate-300 truncate mt-0.5">
                  {userEmail}
                </p>
              </div>

              <div className="p-1.5">
                <Link
                  to="/profile"
                  onClick={() => setIsProfileOpen(false)}
                  className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-indigo-50/70 hover:text-indigo-700 rounded-xl transition-colors"
                >
                  <User className="w-4 h-4 text-slate-400" />
                  <span>My Profile</span>
                </Link>
              </div>

              <div className="p-1.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Notifications Modal */}
      <NotificationModal
        open={showNotifications}
        onClose={() => setShowNotifications(false)}
      />

      {/* Click-outside Backdrop */}
      {(isProfileOpen || showNotifications) && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => {
            setIsProfileOpen(false);
            setShowNotifications(false);
          }}
        />
      )}
    </header>
  );
};

export default Navbar;
