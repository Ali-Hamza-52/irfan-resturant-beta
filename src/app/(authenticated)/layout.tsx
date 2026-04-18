'use client';

import { SidebarProvider, Sidebar, SidebarContent, SidebarHeader, SidebarFooter, SidebarInset, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarGroup, SidebarGroupLabel, SidebarGroupContent, SidebarTrigger } from '@/components/ui/sidebar';
import { usePathname, useRouter } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '@/lib/redux/store';
import { logout } from '@/lib/redux/authSlice';
import Link from 'next/link';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Users, 
  Package, 
  FolderTree, 
  FileText,
  LogOut,
  ChefHat,
  UtensilsCrossed,
  Home
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import UserProfileCard from '@/components/UserProfileCard';
import { useMemo, useState, useEffect } from 'react';

const menuItems = [
  {
    title: 'Welcome',
    icon: Home,
    url: '/welcome',
    roles: ['admin', 'manager', 'waiter'],
  },
  {
    title: 'Dashboard',
    icon: LayoutDashboard,
    url: '/dashboard',
    roles: ['admin', 'manager'],
  },
  {
    title: 'Live Orders',
    icon: ShoppingCart,
    url: '/orders',
    roles: ['admin', 'manager', 'waiter'],
  },
  {
    title: 'Manage Users',
    icon: Users,
    url: '/users',
    roles: ['admin'],
  },
  {
    title: 'Manage Items',
    icon: Package,
    url: '/items',
    roles: ['admin'],
  },
  {
    title: 'Manage Categories',
    icon: FolderTree,
    url: '/categories',
    roles: ['admin'],
  },
  {
    title: 'Manage Tables',
    icon: UtensilsCrossed,
    url: '/tables',
    roles: ['admin', 'manager'],
  },
  {
    title: 'Reports',
    icon: FileText,
    url: '/reports',
    roles: ['admin'],
  },
];

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useDispatch();
  const { user, isInitialized } = useSelector((state: RootState) => state.auth);
  const [isMounted, setIsMounted] = useState(false);

  // Ensure we only render user-dependent content after hydration
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleLogout = () => {
    dispatch(logout());
    router.push('/');
  };

  const avatarInitials = useMemo(() => {
    if (!user?.username) {
      return '';
    }
    return user.username
      .split(' ')
      .map((part) => part.charAt(0).toUpperCase())
      .join('')
      .slice(0, 2);
  }, [user?.username]);

  const filteredMenuItems = useMemo(() => {
    if (!isMounted || !isInitialized || !user) {
      return [];
    }
    return menuItems.filter((item) =>
      item.roles.includes(user?.role || '')
    );
  }, [user, isMounted, isInitialized]);

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="border-b border-sidebar-border p-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary text-primary-foreground">
              <ChefHat className="w-6 h-6" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-sm leading-tight">Arfan Alvi</span>
              <span className="text-xs text-muted-foreground leading-tight">BreakFast & Lunch</span>
            </div>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Main Menu</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {filteredMenuItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.url;
                  return (
                    <SidebarMenuItem key={item.url}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={item.title}
                      >
                        <Link href={item.url}>
                          <Icon className="w-4 h-4" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="border-t border-sidebar-border p-4">
          <div className="space-y-2">
            {isMounted && isInitialized && user && (
              <Dialog>
                <DialogTrigger asChild>
                  <Button
                    variant="ghost"
                    className="w-full justify-start gap-2 h-auto py-2"
                  >
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="text-xs">
                        {avatarInitials || user.username.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col items-start">
                      <span className="text-sm font-medium">{user.username}</span>
                      <span className="text-xs text-muted-foreground capitalize">{user.role}</span>
                    </div>
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[480px]">
                  <DialogHeader>
                    <DialogTitle>User Profile</DialogTitle>
                  </DialogHeader>
                  <UserProfileCard className="w-full" />
                </DialogContent>
              </Dialog>
            )}
            {isMounted && (
              <Button
                variant="ghost"
                className="w-full justify-start gap-2"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </Button>
            )}
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 border-b border-border px-4">
          <SidebarTrigger className="-ml-1" />
          <div className="flex-1" />
        </header>
        <div className="flex flex-1 flex-col gap-4 p-4 md:p-6 lg:p-8">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

