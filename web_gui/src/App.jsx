// App.jsx
//
// This React component connects to ROS 2 through rosbridge using roslibjs,
// then publishes a std_msgs/String message to the /button_press topic every
// time the user clicks the button.
//
// Data flow reminder:
//   This component (roslibjs / WebSocket)
//     -> rosbridge_server (ws://localhost:9090)
//     -> ROS 2 topic /button_press
//     -> the Python button_listener node
//
// For students: ROSLIB is the browser library that speaks the rosbridge
// protocol. A "Topic" object is how we publish/subscribe from JavaScript.

import { useEffect, useRef, useState } from 'react';
import ROSLIB from 'roslib';

// The rosbridge URL comes from a Vite environment variable (set in
// docker-compose.yml for the local flow). If it is missing (e.g. in GitHub
// Codespaces), we connect to "/rosbridge" on THIS same origin. The Vite dev
// server proxies that WebSocket to rosbridge (see web_gui/vite.config.js), so
// the browser only ever talks to the already-authenticated 5173 origin and we
// never have to expose port 9090 publicly.
function defaultRosbridgeUrl() {
  if (typeof window !== 'undefined' && window.location) {
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${wsProtocol}//${window.location.host}/rosbridge`;
  }
  return 'ws://localhost:9090';
}

const ROSBRIDGE_URL =
  import.meta.env.VITE_ROSBRIDGE_URL || defaultRosbridgeUrl();

export default function App() {
  // Connection status shown to the user: 'connected' | 'disconnected' | 'error'
  const [status, setStatus] = useState('disconnected');
  // How many times the button has been clicked.
  const [clickCount, setClickCount] = useState(0);
  // temperature
  const [temperature, setTemperature] = useState(0);
  // Most recent action published to ROS, shown in the UI.
  const [lastMessage, setLastMessage] = useState('No action sent yet');

  // We keep the ROS connection and the Topic object in refs so they survive
  // re-renders without being re-created.
  const rosRef = useRef(null);
  const topicRef = useRef(null);
  const temperatureTopicRef = useRef(null);

  useEffect(() => {
    // 1. Create the connection to rosbridge.
    const ros = new ROSLIB.Ros({ url: ROSBRIDGE_URL });
    rosRef.current = ros;

    // 2. React to connection lifecycle events.
    ros.on('connection', () => setStatus('connected'));
    ros.on('error', () => setStatus('error'));
    ros.on('close', () => setStatus('disconnected'));

    // 3. Describe the topic we want to publish on. This MUST match the topic
    //    name and message type that the Python node subscribes to.
    topicRef.current = new ROSLIB.Topic({
      ros,
      name: '/button_press',
      messageType: 'std_msgs/String',
    });

    temperatureTopicRef.current = new ROSLIB.Topic({
      ros,
      name: '/sensor/temperature',
      messageType: 'std_msgs/Float32',
    });

    temperatureTopicRef.current.subscribe((message) => {
      setTemperature(message.data);
    });

    // Clean up the connection when the component unmounts.
    return () => ros.close();
  }, []);

  // Publish a specific action label to ROS 2 and bump the counter.
  const publishAction = (actionLabel) => {
    const nextCount = clickCount + 1;
    setClickCount(nextCount);
    setLastMessage(actionLabel);

    // Build a std_msgs/String message. The single field is `data`.
    const message = new ROSLIB.Message({
      data: `${actionLabel}. Count = ${nextCount}`,
    });

    // Publish it to /button_press. rosbridge forwards it into ROS 2.
    if (topicRef.current) {
      topicRef.current.publish(message);
    }
  };

  // --- Simple inline styles (no Tailwind, beginner-friendly) ----------------
  const styles = {
    page: {
      fontFamily: 'system-ui, Arial, sans-serif',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      backgroundColor: '#f4f6f8',
      color: '#1a1a1a',
      margin: 0,
    },
    card: {
      backgroundColor: '#ffffff',
      padding: '2.5rem',
      borderRadius: '12px',
      boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
      textAlign: 'center',
      maxWidth: '420px',
      width: '90%',
    },
    title: { marginTop: 0, fontSize: '1.5rem' },
    status: {
      display: 'inline-block',
      padding: '0.4rem 0.9rem',
      borderRadius: '999px',
      fontWeight: 600,
      fontSize: '0.9rem',
      marginBottom: '1.5rem',
      color: '#ffffff',
      backgroundColor:
        status === 'connected'
          ? '#22a06b'
          : status === 'error'
          ? '#d9480f'
          : '#868e96',
    },
    buttonRow: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: '0.75rem',
      justifyContent: 'center',
    },
    button: {
      fontSize: '0.95rem',
      fontWeight: 600,
      padding: '0.85rem 1.1rem',
      border: 'none',
      borderRadius: '8px',
      backgroundColor: status === 'connected' ? '#1971c2' : '#adb5bd',
      color: '#ffffff',
      cursor: status === 'connected' ? 'pointer' : 'not-allowed',
      transition: 'background-color 0.2s',
    },
    count: { marginTop: '1.25rem', fontSize: '0.95rem', color: '#495057' },
    lastMessage: {
      marginTop: '0.75rem',
      fontSize: '0.9rem',
      color: '#495057',
      fontWeight: 500,
    },
    hint: { marginTop: '1.5rem', fontSize: '0.8rem', color: '#868e96' },
  };

  // Human-readable status text.
  const statusText =
    status === 'connected'
      ? 'Connected to ROS 2'
      : status === 'error'
      ? 'Connection error'
      : 'Disconnected';

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>ROS 2 + React Starter</h1>

        <div style={styles.status}>{statusText}</div>

        <div style={styles.buttonRow}>
          <button
            style={styles.button}
            onClick={() => publishAction('Button clicked from React GUI')}
            disabled={status !== 'connected'}
          >
            Send Message to ROS
          </button>
          <button
            style={styles.button}
            onClick={() => publishAction('Start Recording')}
            disabled={status !== 'connected'}
          >
            Start Recording
          </button>
          <button
            style={styles.button}
            onClick={() => publishAction('Stop Recording')}
            disabled={status !== 'connected'}
          >
            Stop Recording
          </button>
          <button
            style={styles.button}
            onClick={() => publishAction('Reset')}
            disabled={status !== 'connected'}
          >
            Reset
          </button>
        </div>

        <div style={styles.count}>Messages sent: {clickCount}</div>
        <div style={styles.lastMessage}>Last action: {lastMessage}</div>
        <div style={styles.lastMessage}>Temperature: {temperature.toFixed(2)} °C</div>
        <div style={styles.hint}>
          Publishing <code>std_msgs/String</code> to <code>/button_press</code>
          <br />
          rosbridge: <code>{ROSBRIDGE_URL}</code>
        </div>
      </div>
    </div>
  );
}
