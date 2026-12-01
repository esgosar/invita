import React, { useEffect } from 'react';
import type { Experience, Host } from '../types/cms';
import {
  ELEMENTS_META,
  formatExplorers,
  formatGTQ,
  getExperienceElements,
  resolveExperienceHosts,
} from '../utils/cmsLogic';
import { HostSellos } from './HostSellos';
import { HostNameLinks } from './HostNameLinks';
import { ResilientImage } from './ResilientImage';
import { SocialLinksRow } from './SocialLinksRow';
import '../styles/publicSite.css';

interface HostPublicPageProps {
  host: Host | null;
  hosts: Host[];
  experiences: Experience[];
  onNavigateHome: () => void;
  onSelectExperience: (exp: Experience) => void;
}

export const HostPublicPage: React.FC<HostPublicPageProps> = ({
  host,
  hosts,
  experiences,
  onNavigateHome,
  onSelectExperience,
}) => {
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [host?.id]);

  const header = (
    <header className="nav solida">
      <div className="nav-fila">
        <a
          href="/"
          className="logo"
          aria-label="INVITÁ, inicio"
          onClick={(e) => {
            e.preventDefault();
            onNavigateHome();
          }}
        >
          INVIT
          <span className="logo-a">
            A<i className="tilde" />
          </span>
        </a>
      </div>
    </header>
  );

  if (!host) {
    return (
      <div className="invita-public pagina-anfitrion">
        {header}
        <main className="anfp">
          <h1>No encontramos este anfitrión</h1>
          <button type="button" className="btn btn-naranja" onClick={onNavigateHome}>
            Ver todas las experiencias
          </button>
        </main>
      </div>
    );
  }

  const isAgency = host.tipo === 'Agencia';
  const hostExperiences = experiences.filter((e) => (e.anfitrionesIds || []).includes(host.id));

  return (
    <div className="invita-public pagina-anfitrion">
      {header}
      <main className="anfp">
        <nav className="anfp-migas" aria-label="Ruta de navegación">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
          >
            Inicio
          </a>
          <span aria-hidden="true">›</span>
          <span>Anfitriones</span>
          <span aria-hidden="true">›</span>
          <span>{host.nombre}</span>
        </nav>

        <section className="anfp-perfil">
          <span className={`anfp-foto${isAgency ? ' anfp-foto-logo' : ''}`}>
            <ResilientImage
              src={host.fotoUrl}
              alt={isAgency ? `Logo de ${host.nombre}` : host.nombre}
              variant="avatar"
              isLogo={isAgency}
            />
          </span>
          <div className="anfp-datos">
            <span className="anfp-tipo">{host.tipo}</span>
            <h1>{host.nombre}</h1>
            <div className="anfp-sellos">
              <HostSellos host={host} />
            </div>
            {host.especialidad && <p className="anfp-esp">{host.especialidad}</p>}
            {host.biografia && <p className="anfp-bio">{host.biografia}</p>}
            <div className="anfp-num">
              <div>
                <b>{host.rating.toFixed(1)} ★</b>
                <small>calificación</small>
              </div>
              <div>
                <b>{formatExplorers(host.exploradoresAtendidos)}</b>
                <small>exploradores</small>
              </div>
              <div>
                <b>{hostExperiences.length}</b>
                <small>{hostExperiences.length === 1 ? 'experiencia' : 'experiencias'}</small>
              </div>
              {host.idiomas && host.idiomas.length > 0 && (
                <div>
                  <b>{host.idiomas.join(', ')}</b>
                  <small>{host.idiomas.length === 1 ? 'idioma' : 'idiomas'}</small>
                </div>
              )}
            </div>
            <SocialLinksRow host={host} variant="public" />
          </div>
        </section>

        <section className="anfp-exps">
          <h2>
            Experiencias con {host.nombre}{' '}
            <small>({hostExperiences.length})</small>
          </h2>
          {hostExperiences.length === 0 ? (
            <p className="anfp-vacio">
              Este anfitrión todavía no tiene experiencias publicadas.
            </p>
          ) : (
            <div className="anfp-grid">
              {hostExperiences.map((exp) => {
                const assigned = resolveExperienceHosts(exp, hosts);
                const others = assigned.filter((h) => h.id !== host.id);
                const elements = getExperienceElements(exp);
                const ratingVal = exp.rating ?? host.rating ?? 4.9;
                const libres = exp.cuposDisponibles;
                return (
                  <article key={exp.id} className="prod">
                    <button
                      type="button"
                      className="prod-boton"
                      onClick={() => onSelectExperience(exp)}
                      aria-label={`Ver ${exp.titulo}`}
                    />
                    <figure>
                      <ResilientImage src={exp.imagenPrincipal} alt="" />
                      {libres > 0 && libres <= 3 ? (
                        <span className="prod-badge">Quedan {libres} cupos</span>
                      ) : libres === 0 ? (
                        <span className="prod-badge">Cupo lleno</span>
                      ) : null}
                    </figure>
                    <div className="prod-info">
                      <span className="prod-lugar">{exp.lugar || exp.destino}</span>
                      <h3>{exp.titulo}</h3>
                      <span className="prod-meta">
                        {exp.duracion}
                        {others.length > 0 && (
                          <>
                            {' · junto a '}
                            <HostNameLinks hosts={others} />
                          </>
                        )}
                      </span>
                      <span className="prod-els">
                        {elements.map((el) => (
                          <span
                            key={el}
                            style={{ '--c': ELEMENTS_META[el]?.dotColor } as React.CSSProperties}
                          >
                            {el}
                          </span>
                        ))}
                      </span>
                      <div className="prod-pie">
                        <span className="prod-rating">
                          <i>★</i> <b>{ratingVal.toFixed(1)}</b>
                        </span>
                        <span className="prod-precio">
                          Desde <b>{formatGTQ(exp.precioGTQ)}</b>
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
