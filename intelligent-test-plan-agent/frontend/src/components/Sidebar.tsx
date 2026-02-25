import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Settings, History, Zap } from 'lucide-react';
import { cn } from '../utils/cn';
import { motion } from 'framer-motion';

const Sidebar = () => {
    const navItems = [
        { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
        { to: '/history', icon: History, label: 'History' },
        { to: '/settings', icon: Settings, label: 'Settings' },
    ];

    return (
        <motion.aside
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="w-64 border-r border-border bg-secondary/10 flex flex-col h-full shrink-0 backdrop-blur-md"
        >
            <div className="p-6 flex items-center gap-3">
                <motion.div
                    whileHover={{ scale: 1.1, rotate: 10 }}
                    className="bg-primary p-2 rounded-xl shadow-lg shadow-primary/20"
                >
                    <Zap className="w-6 h-6 text-primary-foreground fill-current" />
                </motion.div>
                <h1 className="font-bold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-br from-foreground to-muted-foreground">
                    AI Test Pilot
                </h1>
            </div>

            <nav className="flex-1 px-4 py-8 space-y-2">
                {navItems.map((item, index) => (
                    <motion.div
                        key={item.to}
                        initial={{ x: -10, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.1 * index + 0.3 }}
                    >
                        <NavLink
                            to={item.to}
                            className={({ isActive }) =>
                                cn(
                                    "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-300 group text-sm font-medium relative",
                                    isActive
                                        ? "bg-secondary text-primary shadow-inner"
                                        : "text-muted-foreground hover:bg-secondary/40 hover:text-foreground"
                                )
                            }
                        >
                            <item.icon className="w-5 h-5 transition-transform group-hover:scale-110" />
                            <span>{item.label}</span>
                            {/* Active Indicator Sparkle */}
                            <NavLink to={item.to} className={({ isActive }) => cn(
                                "absolute left-0 w-1 h-6 bg-primary rounded-r-full transition-opacity duration-300",
                                isActive ? "opacity-100" : "opacity-0"
                            )} />
                        </NavLink>
                    </motion.div>
                ))}
            </nav>

            <div className="p-6 mt-auto">
                <motion.div
                    whileHover={{ y: -2 }}
                    className="bg-gradient-to-br from-secondary/40 to-secondary/10 border border-border/50 rounded-2xl p-4 flex flex-col gap-2 shadow-xl"
                >
                    <p className="text-[10px] uppercase font-bold text-primary/70 tracking-[0.2em]">Engine Status</p>
                    <div className="flex items-center gap-3">
                        <span className="relative flex h-2.5 w-2.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                        </span>
                        <span className="text-xs font-bold text-emerald-400/90 tracking-wide">SYSTEM READY</span>
                    </div>
                </motion.div>
            </div>
        </motion.aside>
    );
};

export default Sidebar;
