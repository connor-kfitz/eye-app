import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F8FC',
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 72,
    paddingBottom: 44,
  },
  eyebrow: {
    color: '#5267A6',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  title: {
    color: '#16213E',
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.8,
    marginTop: 8,
  },
  description: {
    color: '#53617C',
    fontSize: 16,
    lineHeight: 24,
    marginTop: 12,
  },
  statusCard: {
    alignItems: 'center',
    backgroundColor: '#EAF0FF',
    borderRadius: 16,
    flexDirection: 'row',
    marginTop: 28,
    padding: 16,
  },
  statusCardListening: {
    backgroundColor: '#E4F8F1',
  },
  statusDot: {
    backgroundColor: '#687896',
    borderRadius: 7,
    height: 14,
    marginRight: 12,
    width: 14,
  },
  statusDotActive: {
    backgroundColor: '#18A674',
  },
  statusText: {
    flex: 1,
  },
  statusTitle: {
    color: '#1F2A44',
    fontSize: 15,
    fontWeight: '700',
  },
  statusDetail: {
    color: '#53617C',
    fontSize: 13,
    marginTop: 2,
  },
  listenButton: {
    alignItems: 'center',
    backgroundColor: '#3D5AFE',
    borderRadius: 14,
    marginTop: 14,
    paddingVertical: 17,
  },
  stopButton: {
    backgroundColor: '#C3423F',
  },
  disabledButton: {
    backgroundColor: '#AAB4C9',
  },
  pressedButton: {
    opacity: 0.82,
  },
  listenButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  error: {
    color: '#A72A2A',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 14,
  },
  transcriptCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#DEE4F0',
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 24,
    minHeight: 116,
    padding: 18,
  },
  cardLabel: {
    color: '#73809C',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  transcript: {
    color: '#27324D',
    fontSize: 16,
    lineHeight: 23,
    marginTop: 10,
  },
  form: {
    marginTop: 24,
  },
  fieldGroup: {
    marginBottom: 18,
  },
  fieldLabel: {
    color: '#33405B',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderColor: '#D5DDEA',
    borderRadius: 12,
    borderWidth: 1,
    color: '#16213E',
    fontSize: 16,
    minHeight: 52,
    paddingHorizontal: 14,
  },
  privacy: {
    color: '#62708B',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
    textAlign: 'center',
  },
});
