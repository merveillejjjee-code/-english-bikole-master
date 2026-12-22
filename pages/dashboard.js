import { useEffect, useRef } from 'react';
import Head from 'next/head';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../lib/auth';
import prisma from '../lib/prisma';

export default function Dashboard({ user }) {
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (window.__EM_LOADED__) {
      window.location.reload();
      return;
    }
    window.__EM_LOADED__ = true;
    window.__EM_USER__ = user;
    const script = document.createElement('script');
    script.src = '/app.js';
    document.body.appendChild(script);
  }, [user]);

  return (
    <>
      <Head><title>English BIKOLE Master</title></Head>
      <div id="app"></div>
    </>
  );
}

export async function getServerSideProps(context) {
  const session = await getServerSession(context.req, context.res, authOptions);
  if (!session || !session.user) {
    return { redirect: { destination: '/login', permanent: false } };
  }
  const dbUser = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!dbUser) {
    return { redirect: { destination: '/login', permanent: false } };
  }
  return {
    props: {
      user: {
        name: dbUser.name || '',
        email: dbUser.email,
        role: dbUser.role,
        progress: dbUser.progress || {},
      },
    },
  };
}
