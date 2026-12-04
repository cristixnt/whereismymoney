/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import Layout from './components/Layout';
import Home from './screens/Home';
import Bills from './screens/Bills';
import Budgets from './screens/Budgets';
import AddTransaction from './screens/AddTransaction';
import Transactions from './screens/Transactions';
import Categories from './screens/Categories';
import Login from './screens/Login';
import Profile from './screens/Profile';
import Landing from './screens/Landing';
import { supabase } from './lib/supabase';
import { PrivacyProvider } from './context/PrivacyContext';
import { LanguageProvider } from './context/LanguageContext';
import { clearUserSessionStorage } from './lib/formatters';

export default function App() {
  const [appState, setAppState] = useState<'landing' | 'login' | 'app'>('landing');
  const [currentTab, setCurrentTab] = useState('home');
  const [editingTransaction, setEditingTransaction] = useState<any>(null);

  useEffect(() => {
    if (supabase) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) {
          const currency = session.user.user_metadata?.currency;
          if (currency) {
            localStorage.setItem('user_currency', currency);
          }
          setAppState('app');
        }
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session) {
          const currency = session.user.user_metadata?.currency;
          if (currency) {
            localStorage.setItem('user_currency', currency);
          }
          setAppState('app');
        } else {
          clearUserSessionStorage();
          setAppState('landing');
        }
      });

      return () => subscription.unsubscribe();
    }
  }, []);

  const handleEditTransaction = (transaction: any) => {
    setEditingTransaction(transaction);
    setCurrentTab('add');
  };

  const handleCancelAdd = () => {
    setEditingTransaction(null);
    setCurrentTab('home');
  };

  return (
    <LanguageProvider>
      <PrivacyProvider>
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: '#1e1e24',
              color: '#fff',
              borderRadius: '12px',
              border: '1px solid rgba(255,255,255,0.1)',
            },
          }}
        />

        {appState === 'landing' && (
          <Landing onLogin={() => setAppState('login')} onGetStarted={() => setAppState('login')} />
        )}

        {appState === 'login' && (
          <Login onLogin={() => setAppState('app')} onBack={() => setAppState('landing')} />
        )}

        {appState === 'app' && (
          <Layout currentTab={currentTab} setCurrentTab={setCurrentTab}>
            {currentTab === 'home' && (
              <Home onEditTransaction={handleEditTransaction} setCurrentTab={setCurrentTab} />
            )}
            {currentTab === 'bills' && <Bills />}
            {currentTab === 'budgets' && <Budgets />}
            {currentTab === 'add' && (
              <AddTransaction
                onCancel={handleCancelAdd}
                transactionToEdit={editingTransaction}
                setCurrentTab={setCurrentTab}
              />
            )}
            {currentTab === 'transactions' && (
              <Transactions
                onEditTransaction={handleEditTransaction}
                onBack={() => setCurrentTab('home')}
              />
            )}
            {currentTab === 'categories' && <Categories onBack={() => setCurrentTab('home')} />}
            {currentTab === 'profile' && (
              <Profile
                onBack={() => setCurrentTab('home')}
                onLogout={() => {
                  clearUserSessionStorage();
                  if (supabase) supabase.auth.signOut();
                  setAppState('landing');
                }}
              />
            )}
          </Layout>
        )}
      </PrivacyProvider>
    </LanguageProvider>
  );
}
