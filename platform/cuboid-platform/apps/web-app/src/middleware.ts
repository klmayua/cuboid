import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const PUBLIC_ROUTES = ['/signin', '/signup', '/forgot-password', '/reset-password', '/verify', '/offline'];
const ONBOARDING_ROUTES = ['/welcome', '/kyc', '/kyb', '/organization', '/wallet-setup'];

function isDemoAuthenticated(request: NextRequest): boolean {
  return request.cookies.has('cuboid-demo-session');
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname === '/manifest.webmanifest' ||
    pathname === '/manifest.json' ||
    pathname === '/sw.js' ||
    pathname.startsWith('/icons/')
  ) {
    return NextResponse.next();
  }

  if (PUBLIC_ROUTES.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  const token = request.cookies.get('cuboid-access-token')?.value;

  if (isDemoAuthenticated(request)) {
    return NextResponse.next();
  }

  if (!token) {
    return NextResponse.redirect(new URL('/signin', request.url));
  }

  if (ONBOARDING_ROUTES.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.png$|.*\\.svg$|manifest\\.webmanifest|sw\\.js).*)',
  ],
};
