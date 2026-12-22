import { internet, onPhone, privateRows } from '../src/device'
import { usePhoneAlerts } from '../src/alerts'
import { offline } from '../src/offline'
import { exitLocal, startNearby } from '../src/data'
import { supported, setPaused } from '../src/nearby'
import { useKeyboardVisibility } from '../src/keyboard'
import * as Links from 'expo-linking'
import { CalendarDays, ChevronLeft, Heart, House, Images, MessageCircle, X } from 'lucide-react-native'
import { useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  AppState,
  BackHandler,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  View,
  useColorScheme,
  useWindowDimensions,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AccountPanel, Auth, Setup, accounts } from '../src/account'
import { client, demo, load, make, previews, run } from '../src/data'
import { Body, Item, Snapshot, today } from '../src/domain'
import { Finance, financial } from '../src/finance'
import { Header, Home } from '../src/home'
import { Outbox } from '../src/outbox'
import { Chat, SocialPanel, Us } from '../src/social'
import { Calendar, Memories, StoryPanel } from '../src/stories'
import {
  App,
  Button,
  Context,
  Icon,
  Note,
  Panel,
  T,
  Tap,
  Theme,
  dark,
  light,
  palettes,
  row,
  spread,
} from '../src/ui'
const tabs = [
  ['Inicio', House, Home],
  ['Recuerdos', Images, Memories],
  ['Calendario', CalendarDays, Calendar],
  ['Chat', MessageCircle, Chat],
  ['Nosotros', Heart, Us],
] as const
export default function Nido() {
  useKeyboardVisibility()
  const incoming = Links.useURL()
  useEffect(() => {
    if (Platform.OS === 'web' || !client || !incoming) return
    const auth = client.auth,
      code = Links.parse(incoming).queryParams?.code
    if (typeof code === 'string') auth.exchangeCodeForSession(code)
  }, [incoming])
  const [setup, help] = useState(false)
  const [finance, showFinance] = useState(false)
  const [id, user] = useState(demo ? 'user0' : ''),
    [snapshot, set] = useState<Snapshot>(),
    [tab, select] = useState(0),
    [stack, push] = useState<Panel[]>([]),
    [msg, say] = useState(''),
    [error, fail] = useState(''),
    [busy, wait] = useState(false)
  const outbox = useRef(new Outbox()).current
  const seq = useRef(0),
    lock = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const { width } = useWindowDimensions(),
    small = width < 760,
    wide = width >= 985
  const s = snapshot?.me.id === id ? snapshot : undefined
  const settings = s?.items.find((x) => x.kind === 'settings')?.body || {}
  const os = useColorScheme(),
    p =
      settings.theme === 'Oscuro' || (settings.theme === 'Sistema' && os === 'dark')
        ? dark
        : { ...light, ...palettes[settings.palette || ''] }
  const panel = stack.at(-1) || { page: '' }
  usePhoneAlerts(s, settings, () => push([{ page: 'Notificaciones' }]))
  function notify(t: string) {
    say(t)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => say(''), 3400)
  }
  function switchUser(v: string) {
    previews.clear()
    outbox.reset()
    seq.current++
    showFinance(false)
    help(false)
    if ((offline || internet) && !v) exitLocal()
    user(v)
    set(undefined)
    push([])
    select(0)
    say('')
    fail('')
  }
  function go(i: number) {
    push([])
    showFinance(false)
    select(i)
  }
  function close() {
    push((a) => a.slice(0, -1))
  }
  function open(page: string, key?: string, body?: Body) {
    if (page === 'Finanzas') {
      push([])
      showFinance(true)
      return
    }
    if (
      !s?.pair &&
      [
        'Nuevo plan',
        'Nuevo recuerdo',
        'Gestos de cariño',
        'Nuestro momento',
        'Nuestros sueños',
        'Ideas para citas',
        'Cartas',
      ].includes(page)
    )
      page = 'Vincular pareja'
    push((a) => [...a, { page, id: key, body }])
  }
  useEffect(() => {
    if (!id || !offline) return
    const visibility = () => setPaused(document.hidden)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('nido-resume', visibility)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('nido-resume', visibility)
    }
  }, [id])
  const liveRefresh = useRef(refresh)
  liveRefresh.current = refresh
  useEffect(() => {
    if (id && supported())
      return startNearby(id, () => {
        void liveRefresh.current()
      })
  }, [id])
  async function refresh() {
    const version = ++seq.current
    try {
      let data = await load(id)
      if (version !== seq.current || data.me.id !== id) return
      if (await outbox.flush(data, (item) => run(data, 'save', item))) data = await load(id)
      if (version !== seq.current) return
      if (
        (s?.pair && data.pair?.id !== s.pair.id) ||
        (s?.agreement?.status === 'active' && s.agreement.id !== data.agreement?.id)
      ) {
        previews.clear()
        push([])
        showFinance(false)
        select(0)
      }
      set(data)
      fail('')
    } catch (e) {
      if (version === seq.current) {
        fail(
          e instanceof Error && e.message.includes('Nido-para-dos.sql')
            ? e.message
            : 'No se pudo actualizar Nido. Revisa tu conexión.',
        )
      }
    }
  }
  useEffect(() => {
    if (!client) return
    const { data } = client.auth.onAuthStateChange((event, session) => {
      const next = session?.user.id || ''
      if (event === 'PASSWORD_RECOVERY') {
        switchUser(next)
        open('Cambiar contraseña')
      } else if (event !== 'TOKEN_REFRESHED' && next !== id) switchUser(next)
    })
    return () => data.subscription.unsubscribe()
  }, [id])
  useEffect(() => {
    if (!id) return
    refresh()
    const interval = setInterval(
      () => {
        if (!internet || !document.hidden) void refresh()
      },
      demo ? 60000 : internet && !s?.pair ? 6000 : 20000,
    )
    const sub = AppState.addEventListener('change', (v) => {
      if (v === 'active') refresh()
    })
    const channel = client
      ?.channel('changes-' + id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'records' }, refresh)
      .subscribe()
    return () => {
      clearInterval(interval)
      sub.remove()
      if (channel) client?.removeChannel(channel)
      seq.current++
    }
  }, [id, s?.pair?.id, s?.agreement?.id, s?.agreement?.status])
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (finance) {
        showFinance(false)
        return true
      }
      if (tab) {
        go(0)
        return true
      }
      return false
    })
    return () => back.remove()
  }, [tab, finance])
  useEffect(() => {
    if (!offline && !internet) return
    window.nidoBack = () => {
      if (stack.length) close()
      else if (finance) showFinance(false)
      else if (tab) go(0)
      else return false
      return true
    }
    return () => {
      delete window.nidoBack
    }
  }, [stack.length, tab, finance])
  const doIt: App['doIt'] = async (a, v, msg = '', stay = false) => {
    if (!s || lock.current) return false
    lock.current = true
    wait(true)
    try {
      const out = await run(s, a, v)
      if (internet && (a === 'save' || a === 'remove') && onPhone(v, s.me.id)) {
        const rows = await privateRows(s.me.id)
        set((prev) =>
          prev?.me.id === s.me.id
            ? {
                ...prev,
                items: [
                  ...rows,
                  ...prev.items.filter((r) => !onPhone(r, s.me.id) || r.body.kind === 'withdraw'),
                ],
              }
            : prev,
        )
      } else await refresh()
      if (!stay) close()
      if (msg) notify(msg)
      return out || true
    } catch (e) {
      if (e instanceof TypeError && a === 'save' && outbox.add(v)) {
        fail('Sin conexión.')
        if (!stay) close()
        notify('Mensaje pendiente de envío.')
        return true
      }
      notify((e as Error).message)
      return false
    } finally {
      lock.current = false
      wait(false)
    }
  }
  const save: App['save'] = async (k, b, space, old, stay, unlock) => {
    try {
      return await doIt(
        'save',
        make(s!, k, b, space, old, unlock),
        k === 'message' && b.category
          ? 'Gesto enviado al chat'
          : ['star', 'reaction', 'message', 'settings', 'comment'].includes(k)
            ? ''
            : 'Guardado',
        stay,
      )
    } catch (e) {
      notify((e as Error).message)
      return false
    }
  }
  const Page = tabs[tab][2]
  const app = s && {
    s,
    settings,
    day: today(settings.zone),
    panel,
    small,
    wide,
    open,
    go,
    close,
    notify,
    switchUser,
    save,
    doIt,
    items: (k: Item['kind']) => s.items.filter((i) => i.kind === k),
    busy,
    refresh,
  }
  const toast = msg ? (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        bottom: 100,
        alignSelf: 'center',
        maxWidth: '90%',
        backgroundColor: p.ink,
        paddingVertical: 12,
        paddingHorizontal: 18,
        borderRadius: 18,
      }}
      accessibilityLiveRegion="polite"
    >
      <T c={p.bg} f="medium">
        {msg}
      </T>
    </View>
  ) : null
  const pad = small ? 17 : width > 1100 ? 44 : 29
  return (
    <Theme.Provider value={p}>
      <SafeAreaView style={{ flex: 1, backgroundColor: p.bg }}>
        <StatusBar barStyle={p === dark || p.bg === '#15162b' ? 'light-content' : 'dark-content'} />
        {!id ? (
          <Auth enter={switchUser} />
        ) : internet && setup ? (
          <Setup
            done={() => {
              help(false)
              void refresh()
            }}
          />
        ) : !s ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 }}>
            {error ? (
              <>
                <View style={{ paddingHorizontal: 30 }}>
                  <T>{error}</T>
                </View>
                {internet && (
                  <Button soft on={() => help(true)}>
                    Configurar por primera vez
                  </Button>
                )}
                <Button on={refresh}>Reintentar</Button>
                {internet && (
                  <Button
                    soft
                    on={async () => {
                      await client?.auth.signOut({ scope: 'local' })
                    }}
                  >
                    Cerrar sesión
                  </Button>
                )}
              </>
            ) : (
              <ActivityIndicator color={p.accent} />
            )}
          </View>
        ) : (
          <Context.Provider value={app!}>
            <KeyboardAvoidingView
              style={{ flex: 1 }}
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
              <ScrollView
                key={finance ? 'finance' : tab}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{
                  width: '100%',
                  maxWidth: 1240,
                  alignSelf: 'center',
                  paddingHorizontal: pad,
                  paddingTop: small ? 5 : 0,
                  paddingBottom: 32,
                  flexGrow: 1,
                }}
              >
                {!finance && <Header />}
                {(error || outbox.pending(s).length > 0) && (
                  <View style={{ gap: 8, paddingBottom: 12 }}>
                    <Note>
                      {error ? 'Sin conexión. Los datos pueden haber cambiado. ' : ''}
                      {outbox.pending(s).length > 0
                        ? 'Mensajes pendientes en memoria · ' +
                          outbox.pending(s).length +
                          '. Mantén Nido abierto.'
                        : ''}
                    </Note>
                    <Button soft on={refresh}>
                      Reintentar
                    </Button>
                  </View>
                )}
                {finance ? (
                  <Context.Provider
                    value={{ ...app!, panel: { page: 'Finanzas' }, close: () => showFinance(false) }}
                  >
                    <Finance />
                  </Context.Provider>
                ) : (
                  <Page />
                )}
              </ScrollView>
              <View
                style={{
                  backgroundColor: p.paper,
                  borderTopWidth: 1,
                  borderColor: p.border,
                  boxShadow: '0px -3px 18px #58332C08',
                }}
              >
                <View style={{ ...row, gap: 0, maxWidth: 890, width: '100%', alignSelf: 'center' }}>
                  {tabs.map(([name, I], i) => (
                    <Tap
                      key={name}
                      on={() => go(i)}
                      style={{ flex: 1, alignItems: 'center', gap: 5, paddingVertical: small ? 11 : 13 }}
                    >
                      <I
                        size={small ? 23 : 25}
                        fill={!finance && tab === i ? p.rose : 'transparent'}
                        color={!finance && tab === i ? p.rose : p.muted}
                        strokeWidth={1.8}
                      />
                      <T
                        c={!finance && tab === i ? p.accent : p.muted}
                        f={!finance && i === tab ? 'bold' : 'medium'}
                        size={small ? 11 : 13}
                      >
                        {name}
                      </T>
                    </Tap>
                  ))}
                </View>
              </View>
            </KeyboardAvoidingView>
            {!panel.page && toast}
            <Modal animationType="none" visible={!!panel.page} transparent onRequestClose={close}>
              <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={{
                  flex: 1,
                  backgroundColor: '#36232966',
                  alignItems: 'center',
                  justifyContent: small ? 'flex-end' : 'center',
                }}
              >
                <Tap
                  label="Cerrar ventana"
                  on={close}
                  style={{ position: 'absolute', width: '100%', height: '100%' }}
                />
                <View
                  style={{
                    backgroundColor: p.paper,
                    borderRadius: 27,
                    borderBottomLeftRadius: small ? 0 : 27,
                    borderBottomRightRadius: small ? 0 : 27,
                    width: '100%',
                    maxWidth: panel.page === 'Foto' ? 1050 : financial.includes(panel.page) ? 680 : 550,
                    maxHeight: small ? '94%' : '90%',
                    padding: small ? 19 : 26,
                    paddingBottom: small ? 32 : 25,
                    gap: 14,
                  }}
                >
                  <View style={spread}>
                    {stack.length > 1 && <Icon icon={ChevronLeft} on={close} label="Atrás" />}
                    <T f="serif" size={24} style={{ flex: 1 }}>
                      {panel.page}
                    </T>
                    {busy && <ActivityIndicator color={p.accent} />}
                    <Icon icon={X} label="Cerrar" bg={p.bg} on={() => push([])} />
                  </View>
                  <>
                    {stack.map((layer, i) => {
                      const Sheet = accounts.includes(layer.page)
                        ? AccountPanel
                        : financial.includes(layer.page)
                          ? Finance
                          : [
                                'Nuevo recuerdo',
                                'Nuevo plan',
                                'Recuerdo',
                                'Plan',
                                'Editar recuerdo',
                                'Editar plan',
                                'Foto',
                              ].includes(layer.page)
                            ? StoryPanel
                            : SocialPanel
                      return (
                        <Context.Provider key={layer.page + i} value={{ ...app!, panel: layer }}>
                          <ScrollView
                            style={{ display: i === stack.length - 1 ? 'flex' : 'none' }}
                            keyboardShouldPersistTaps="handled"
                            contentContainerStyle={{ gap: 16, paddingBottom: 6, paddingHorizontal: 2 }}
                          >
                            <Sheet />
                          </ScrollView>
                        </Context.Provider>
                      )
                    })}
                  </>
                </View>
                {toast}
              </KeyboardAvoidingView>
            </Modal>
          </Context.Provider>
        )}
      </SafeAreaView>
    </Theme.Provider>
  )
}
