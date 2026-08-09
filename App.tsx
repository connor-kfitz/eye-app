import { StatusBar } from 'expo-status-bar';

import ExamSessionScreen from './src/exam/ExamSessionScreen';

export default function App() {
  return (
    <>
      <ExamSessionScreen />
      <StatusBar style="auto" />
    </>
  );
}
